"""Pembatas percobaan login.

Query-nya sudah parameterized semua, jadi jalur serangan yang tersisa di /auth/login bukan
injeksi melainkan tebak password berulang-ulang. Password di-hash pbkdf2:sha256 (lambat
dicoba satu-satu), tapi tanpa pembatas tidak ada yang menghentikan percobaan ke-sepuluh ribu.

Hitungannya disimpan di memori proses, bukan di DB. Alasannya: service ini jalan satu
replika (lihat setelan Railway), dan pembatas login yang ikut menulis ke DB tiap percobaan
justru memberi penyerang cara membebani DB. Konsekuensinya jelas dan diterima: hitungan
ter-reset kalau service restart atau di-scale ke lebih dari satu replika. Kalau nanti benar
di-scale, ini harus pindah ke Redis -- jangan diam-diam dibiarkan.

Yang dihitung hanya percobaan GAGAL. Login berhasil menghapus hitungannya, supaya orang yang
cuma salah ketik sekali dua kali tidak ikut kena kunci.
"""

import time
from collections import deque
from threading import Lock

# Per username: melindungi satu akun dari ditebak. Angkanya sengaja kecil -- orang yang
# benar-benar lupa password sebaiknya minta admin, bukan menebak 20 kali.
BATAS_AKUN = 5
JENDELA_AKUN = 15 * 60

# Per IP: melindungi dari penyisiran banyak username sekaligus dari satu sumber. Lebih
# longgar karena satu kantor bisa berbagi satu IP publik.
BATAS_IP = 20
JENDELA_IP = 15 * 60

_gagal: dict[str, deque[float]] = {}
_kunci = Lock()

# Kalau tidak dibersihkan, tiap username yang pernah dicoba akan menetap di memori selamanya
# -- penyerang bisa membesarkan dict ini semaunya dengan username karangan.
_MAKS_KUNCI = 10_000


def _bersihkan(sekarang: float) -> None:
    """Buang entri yang semua percobaannya sudah kedaluwarsa. Dipanggil dengan _kunci dipegang."""
    mati = [k for k, d in _gagal.items() if not d or sekarang - d[-1] > max(JENDELA_AKUN, JENDELA_IP)]
    for k in mati:
        del _gagal[k]


def _sisa(kunci: str, batas: int, jendela: int, sekarang: float) -> int:
    d = _gagal.get(kunci)
    if not d:
        return batas
    while d and sekarang - d[0] > jendela:
        d.popleft()
    return batas - len(d)


def cek(username: str, ip: str) -> int:
    """0 kalau boleh mencoba; kalau tidak, jumlah detik sampai boleh mencoba lagi."""
    sekarang = time.time()
    with _kunci:
        for kunci, batas, jendela in (
            (f"akun:{username.lower()}", BATAS_AKUN, JENDELA_AKUN),
            (f"ip:{ip}", BATAS_IP, JENDELA_IP),
        ):
            if _sisa(kunci, batas, jendela, sekarang) > 0:
                continue
            tertua = _gagal[kunci][0]
            return max(1, int(jendela - (sekarang - tertua)))
    return 0


def catat_gagal(username: str, ip: str) -> None:
    sekarang = time.time()
    with _kunci:
        if len(_gagal) > _MAKS_KUNCI:
            _bersihkan(sekarang)
        for kunci in (f"akun:{username.lower()}", f"ip:{ip}"):
            _gagal.setdefault(kunci, deque()).append(sekarang)


def hapus(username: str, ip: str) -> None:
    """Login berhasil -- hitungan akunnya dinolkan.

    Hitungan IP sengaja TIDAK ikut dinolkan: satu login berhasil (misalnya ke akun umpan
    milik penyerang sendiri) tidak boleh jadi cara membersihkan jejak penyisiran.
    """
    with _kunci:
        _gagal.pop(f"akun:{username.lower()}", None)


def alamat(request) -> str:
    """IP pemanggil, sebisanya.

    Di Railway request selalu lewat proxy, jadi `request.client.host` isinya proxy dan
    X-Forwarded-For yang dipakai. Nilai itu bisa dipalsukan klien, jadi pembatas per-IP ini
    memang bukan pertahanan yang kuat -- yang benar-benar melindungi akun adalah pembatas
    per-username di atas, dan itu tidak bisa dielakkan dengan mengarang header.
    """
    xff = request.headers.get("x-forwarded-for", "")
    if xff:
        return xff.split(",")[0].strip()[:64]
    return request.client.host if request.client else "?"
