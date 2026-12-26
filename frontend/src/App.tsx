import { useEffect, useState } from "react";
import {
  SESSION_EXPIRED_EVENT, getStoredAuth, isAllowedRedirect, isTokenExpired, setStoredAuth, touchSession, type AuthUser,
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
  const handingOff = Boolean(auth && redirectTarget);

  // The hand-off lives here rather than in onLogin because an already-signed-in
  // user never passes through the login form: LoginPage is skipped entirely and
  // ?redirect= would be silently dropped, stranding them on the dashboard.
  useEffect(() => {
    if (!auth || !redirectTarget) return;
    window.location.replace(`${redirectTarget}#token=${encodeURIComponent(auth.token)}`);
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

  function onLogin(user: AuthUser) {
    setStoredAuth(user);
    setNotice("");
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
    return null;
  }

  return <DashboardPage auth={auth} onLogout={onLogout} />;
}
