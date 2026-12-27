import { useEffect, useState } from "react";
import {
  api, SESSION_EXPIRED_EVENT, getStoredAuth, isAllowedRedirect, isTokenExpired, setStoredAuth, touchSession, type AuthUser,
} from "./lib/api";
import LoginPage from "./pages/LoginPage";
import DashboardPage from "./pages/DashboardPage";

// Other apps (shipyard-pricing, upcoming ones) bounce unauthenticated users
// here with ?redirect=<their URL>. After login we send the token back to
// that URL instead of showing the Portal dashboard.
function getRedirectTarget(): string | null {
  const target = new URLSearchParams(window.location.search).get("redirect");
  return target && isAllowedRedirect(target) ? target : null;
}

const SESSION_NOTICE = "Sesi kamu sudah habis. Silakan masuk lagi.";

// Dibaca sekali di luar komponen: getStoredAuth() menghapus sesi yang kedaluwarsa, jadi "tadi
// ada sesi" harus dicatat sebelum dia dipanggil.
const hadSession = localStorage.getItem("portal_auth") !== null;
const initialAuth = getStoredAuth();

export default function App() {
  const [auth, setAuth] = useState<AuthUser | null>(initialAuth);
  const [notice, setNotice] = useState(hadSession && !initialAuth ? SESSION_NOTICE : "");
  // Read once on mount - the hand-off below strips nothing from the URL, but a
  // logout would otherwise re-arm it against a stale target.
  const [redirectTarget] = useState(getRedirectTarget);
  // Halaman aplikasi muncul perlahan hanya sesudah login, bukan tiap kali dimuat ulang.
  const [freshLogin, setFreshLogin] = useState(false);
  const [handOffError, setHandOffError] = useState("");
  const handingOff = Boolean(auth && redirectTarget);

  // The hand-off lives here rather than in onLogin because an already-signed-in
  // user never passes through the login form: LoginPage is skipped entirely and
  // ?redirect= would be silently dropped, stranding them on the dashboard.
  useEffect(() => {
    if (!auth || !redirectTarget) return;
    let cancelled = false;
    // Tanya server dulu. Aplikasi lain melempar balik ke sini kalau tokennya ditolak; kalau
    // token yang sama langsung diteruskan lagi, layarnya bolak-balik tanpa henti. Yang ditolak
    // server memunculkan form login lewat SESSION_EXPIRED_EVENT.
    api
      .me(auth.token)
      .then(() => {
        if (!cancelled) window.location.replace(`${redirectTarget}#token=${encodeURIComponent(auth.token)}`);
      })
      .catch((e) => {
        if (!cancelled) setHandOffError(e instanceof Error ? e.message : "Gagal membuka aplikasi");
      });
    return () => {
      cancelled = true;
    };
  }, [auth, redirectTarget]);

  useEffect(() => {
    if (!auth) return;
    const expire = () => {
      setStoredAuth(null);
      setAuth(null);
      setNotice(SESSION_NOTICE);
    };
    const tick = () => (isTokenExpired(auth.token) ? expire() : touchSession());
    tick();
    const interval = setInterval(tick, 30_000);
    const onVisible = () => {
      if (document.visibilityState === "visible") tick();
    };
    window.addEventListener(SESSION_EXPIRED_EVENT, expire);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(interval);
      window.removeEventListener(SESSION_EXPIRED_EVENT, expire);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [auth]);

  // Sesinya sudah disimpan LoginPage, sebelum animasi masuknya jalan.
  function onLogin(user: AuthUser) {
    setNotice("");
    setFreshLogin(true);
    setAuth(user);
  }

  function onLogout() {
    setStoredAuth(null);
    setAuth(null);
  }

  if (!auth) {
    return <LoginPage onLogin={onLogin} notice={notice} />;
  }

  // Navigation is already under way - showing the dashboard would just flash.
  if (handingOff) {
    return handOffError ? <p role="alert" className="note note-error m-6">{handOffError}</p> : null;
  }

  return (
    <div className={freshLogin ? "page-enter" : undefined}>
      <DashboardPage auth={auth} onLogout={onLogout} />
    </div>
  );
}
