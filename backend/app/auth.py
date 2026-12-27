import hashlib
import hmac
from datetime import UTC, datetime, timedelta
from typing import Annotated

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jose import JWTError, jwt
from sqlalchemy import text
from werkzeug.security import check_password_hash, generate_password_hash

from app.config import settings
from app.database import engine

security = HTTPBearer(auto_error=False)


def hash_password(password: str) -> str:
    return generate_password_hash(password, method="pbkdf2:sha256")


def verify_password(plain: str, hashed: str) -> bool:
    return check_password_hash(hashed, plain)


def sidik_password(password_hash: str) -> str:
    """Penanda password yang sedang berlaku, ditulis ke token sebagai klaim `pv`.

    Begitu password diganti, penandanya ikut berubah dan semua token lama tertolak -- tanpa
    kolom baru di tabel `users`. Dikunci dengan JWT_SECRET karena isi token bisa dibaca siapa
    pun yang memegangnya, jadi hash password tidak boleh ikut terbawa.

    Katalog Harga menghitung penanda yang SAMA di backend/app/auth.py-nya. Mengubah rumus ini
    di satu sisi saja membuat semua orang tertolak di sisi lain.
    """
    return hmac.new(
        settings.jwt_secret.encode(), password_hash.encode(), hashlib.sha256
    ).hexdigest()[:32]


def create_access_token(username: str, role: str, password_hash: str) -> str:
    expire = datetime.now(UTC) + timedelta(minutes=settings.access_token_expire_minutes)
    payload = {"sub": username, "role": role, "pv": sidik_password(password_hash), "exp": expire}
    return jwt.encode(payload, settings.jwt_secret, algorithm=settings.jwt_algorithm)


def authenticate_user(username: str, password: str) -> dict | None:
    with engine.connect() as conn:
        row = conn.execute(
            text("SELECT password_hash, role FROM users WHERE username = :u"),
            {"u": username},
        ).fetchone()
    if not row or not verify_password(password, row[0]):
        return None
    return {"username": username, "role": row[1], "password_hash": row[0]}


def get_current_user(
    creds: Annotated[HTTPAuthorizationCredentials | None, Depends(security)],
) -> dict:
    """Baca token dari /auth/login, lalu cocokkan dengan akunnya yang SEKARANG di database.

    Token berlaku 12 jam. Tanpa pencocokan ini, akun yang sudah dihapus atau diganti
    password-nya tetap bisa dipakai sampai token lamanya habis.
    """
    if not creds or creds.scheme.lower() != "bearer":
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Not authenticated")
    try:
        payload = jwt.decode(
            creds.credentials, settings.jwt_secret, algorithms=[settings.jwt_algorithm]
        )
    except JWTError as e:
        raise HTTPException(status_code=401, detail="Invalid or expired token") from e

    username = payload.get("sub")
    if not username:
        raise HTTPException(status_code=401, detail="Invalid token")
    with engine.connect() as conn:
        row = conn.execute(
            text("SELECT password_hash, role FROM users WHERE username = :u"), {"u": username}
        ).fetchone()
    # Token yang terbit sebelum `pv` ada tidak membawanya. Itu habis sendiri dalam hitungan jam;
    # menolaknya cuma akan mengeluarkan semua orang di tengah kerja.
    pv = payload.get("pv")
    if not row or (pv is not None and not hmac.compare_digest(str(pv), sidik_password(row[0]))):
        raise HTTPException(status_code=401, detail="Sesi sudah tidak berlaku. Silakan masuk lagi.")
    return {"username": username, "role": row[1]}


def require_admin(user: Annotated[dict, Depends(get_current_user)]) -> dict:
    if user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    return user
