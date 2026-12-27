const PORTAL_API_BASE = import.meta.env.VITE_PORTAL_API_URL ?? "/api";

// Origins allowed to receive a token via the post-login `redirect` bounce-back.
// Prevents an attacker-crafted `?redirect=` from leaking a freshly issued
// JWT to an arbitrary domain (open redirect).
const ALLOWED_APP_ORIGINS = (import.meta.env.VITE_ALLOWED_APP_ORIGINS ?? "")
  .split(",")
  .map((o: string) => o.trim())
  .filter(Boolean);

export function isAllowedRedirect(url: string): boolean {
  try {
    return ALLOWED_APP_ORIGINS.includes(new URL(url).origin);
  } catch {
    return false;
  }
}

// Sesi yang ditinggal selama ini harus login lagi. Disamakan dengan umur token (12 jam) supaya
// orang cukup masuk sekali sehari. Dulu 10 menit: tab Portal yang ditinggal sebentar untuk
// bekerja di Katalog Harga sudah dianggap habis.
const SESSION_TIMEOUT_MS = 12 * 60 * 60 * 1000;

export type AuthUser = { username: string; role: string; token: string };

export type PortalApp = {
  id: number;
  key: string;
  name: string;
  description: string;
  icon: string;
  base_url: string;
  is_active: boolean;
  sort_order: number;
};

export type PortalUser = {
  id: number;
  username: string;
  role: string;
};

export type AccessGrant = {
  id: number;
  username: string;
  app_id: number;
  app_name: string;
  role: string;
};

/** Token Portal berlaku 12 jam. Token yang sudah lewat ditolak server, jadi jangan dipakai lagi. */
export function isTokenExpired(token: string): boolean {
  try {
    const body = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const { exp } = JSON.parse(atob(body)) as { exp?: number };
    return typeof exp === "number" && exp * 1000 <= Date.now();
  } catch {
    return true;
  }
}

export function getStoredAuth(): AuthUser | null {
  const raw = localStorage.getItem("portal_auth");
  const lastSeenRaw = localStorage.getItem("portal_auth_last_seen");
  if (!raw) return null;
  const lastSeen = lastSeenRaw ? Number(lastSeenRaw) : 0;
  if (!lastSeen || Date.now() - lastSeen > SESSION_TIMEOUT_MS) {
    localStorage.removeItem("portal_auth");
    localStorage.removeItem("portal_auth_last_seen");
    return null;
  }
  try {
    const user = JSON.parse(raw) as AuthUser;
    if (!isTokenExpired(user.token)) return user;
    setStoredAuth(null);
    return null;
  } catch {
    return null;
  }
}

export function setStoredAuth(user: AuthUser | null) {
  if (!user) {
    localStorage.removeItem("portal_auth");
    localStorage.removeItem("portal_auth_last_seen");
  } else {
    localStorage.setItem("portal_auth", JSON.stringify(user));
    localStorage.setItem("portal_auth_last_seen", String(Date.now()));
  }
}

/** Halamannya masih terbuka dan dipakai barusan (touchSession jalan tiap 30 detik)? */
export function wasJustActive(): boolean {
  return Date.now() - Number(localStorage.getItem("portal_auth_last_seen")) < 5 * 60 * 1000;
}

export function touchSession() {
  if (localStorage.getItem("portal_auth")) {
    localStorage.setItem("portal_auth_last_seen", String(Date.now()));
  }
}

/** Dikirim waktu server menolak token, supaya App kembali ke halaman login. */
export const SESSION_EXPIRED_EVENT = "portal:session-expired";

async function request<T>(
  base: string,
  path: string,
  options: RequestInit = {},
  token?: string,
): Promise<T> {
  const headers = new Headers(options.headers);
  if (!headers.has("Content-Type") && !(options.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }
  if (token) headers.set("Authorization", `Bearer ${token}`);

  let res: Response;
  try {
    res = await fetch(`${base}${path}`, { ...options, headers });
  } catch {
    throw new Error("Server tidak bisa dihubungi. Periksa internetmu, lalu coba lagi.");
  }
  if (!res.ok) {
    if (res.status === 401 && token) window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
    if (res.status >= 500) throw new Error("Server sedang bermasalah. Coba lagi sebentar.");
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(typeof err.detail === "string" ? err.detail : JSON.stringify(err.detail));
  }
  return res.json() as Promise<T>;
}

export const api = {
  login(username: string, password: string) {
    return request<{ access_token: string; username: string; role: string }>(
      PORTAL_API_BASE,
      "/auth/login",
      { method: "POST", body: JSON.stringify({ username, password }) },
    );
  },
  me(token: string) {
    return request<{ username: string; role: string }>(PORTAL_API_BASE, "/auth/me", {}, token);
  },
  myApps(token: string) {
    return request<PortalApp[]>(PORTAL_API_BASE, "/apps/me", {}, token);
  },
  listAllApps(token: string) {
    return request<PortalApp[]>(PORTAL_API_BASE, "/apps", {}, token);
  },
  createApp(
    token: string,
    body: { key: string; name: string; description: string; icon: string; base_url: string; sort_order: number },
  ) {
    return request<PortalApp>(PORTAL_API_BASE, "/apps", { method: "POST", body: JSON.stringify(body) }, token);
  },
  listUsers(token: string) {
    return request<PortalUser[]>(PORTAL_API_BASE, "/users", {}, token);
  },
  createUser(token: string, body: { username: string; password: string; role: "user" | "admin" }) {
    return request<PortalUser>(PORTAL_API_BASE, "/users", { method: "POST", body: JSON.stringify(body) }, token);
  },
  deleteUser(token: string, username: string) {
    return request<{ ok: boolean }>(PORTAL_API_BASE, `/users/${encodeURIComponent(username)}`, { method: "DELETE" }, token);
  },
  changePassword(token: string, username: string, new_password: string) {
    return request<{ ok: boolean }>(
      PORTAL_API_BASE,
      "/users/password",
      { method: "POST", body: JSON.stringify({ username, new_password }) },
      token,
    );
  },
  listAccess(token: string) {
    return request<AccessGrant[]>(PORTAL_API_BASE, "/apps/access", {}, token);
  },
  grantAccess(token: string, body: { username: string; app_id: number; role: string }) {
    return request<{ ok: boolean }>(
      PORTAL_API_BASE,
      "/apps/access",
      { method: "POST", body: JSON.stringify(body) },
      token,
    );
  },
  revokeAccess(token: string, body: { username: string; app_id: number }) {
    return request<{ ok: boolean }>(
      PORTAL_API_BASE,
      "/apps/access",
      { method: "DELETE", body: JSON.stringify(body) },
      token,
    );
  },
};

// Daftar aplikasi diambil selagi animasi sesudah login berjalan, supaya halaman utamanya
// langsung terisi. Dipakai sekali; kalau gagal, halaman utama mengambilnya lagi sendiri.
let prefetched: { token: string; apps: Promise<PortalApp[] | null> } | null = null;

export function prefetchApps(token: string) {
  prefetched = { token, apps: api.myApps(token).catch(() => null) };
}

export async function loadApps(token: string): Promise<PortalApp[]> {
  const early = prefetched?.token === token ? prefetched.apps : null;
  prefetched = null;
  return (await early) ?? api.myApps(token);
}
