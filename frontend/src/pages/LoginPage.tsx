import { useState } from "react";
import { ThumbsUp } from "lucide-react";
import { api, type AuthUser, setStoredAuth } from "../lib/api";
import DockScene from "../components/DockScene";
import logoFull from "../assets/logo-full.png";

type Props = { onLogin: (user: AuthUser) => void; notice?: string };

// Lama perpisahan di halaman login, sedikit lebih lama dari .login-leaving di index.css. Dibuat
// pendek: orang login beberapa kali sehari, jadi tidak boleh terasa menunggu.
const WELCOME_MS = 1500;
const WELCOME_REDUCED_MS = 600;

export default function LoginPage({ onLogin, notice }: Props) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [welcome, setWelcome] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await api.login(username, password);
      // Tutup keyboard HP supaya gambar dan jempolnya kelihatan.
      (document.activeElement as HTMLElement | null)?.blur();
      window.scrollTo(0, 0);
      const user = { token: res.access_token, username: res.username, role: res.role };
      // Disimpan sebelum animasinya, supaya memuat ulang di tengah animasi tidak minta login lagi.
      setStoredAuth(user);
      setWelcome(res.username);
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      await new Promise((r) => setTimeout(r, reduced ? WELCOME_REDUCED_MS : WELCOME_MS));
      onLogin(user);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login gagal");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className={`login${welcome ? " login-leaving" : ""}`}>
      <div className="login-scene">
        <p className="login-headline font-display">Satu kali masuk untuk semua aplikasi Dukuh Raya</p>
        <DockScene depart={welcome !== ""} />
      </div>

      <main className="login-form">
        <div className="w-full max-w-sm">
          <img src={logoFull} alt="PT Dukuh Raya Shipyard" className="mb-8 h-12 w-auto sm:h-14" />
          {/* Wadahnya selalu ada: pembaca layar cuma membacakan perubahan di dalam role="status". */}
          <div role="status">
            {welcome && (
              <div className="welcome">
                <span className="welcome-thumb">
                  <ThumbsUp size={44} strokeWidth={1.75} aria-hidden="true" />
                </span>
                <p className="font-display text-2xl font-semibold" style={{ color: "var(--ink)" }}>
                  Selamat datang, {welcome}
                </p>
              </div>
            )}
          </div>
          {!welcome && (
            <>
              <h1 className="font-display mb-6 text-2xl font-semibold" style={{ color: "var(--ink)" }}>
                Masuk ke Portal
              </h1>
              {notice && !error && <p role="status" className="note note-info mb-5">{notice}</p>}
              <form onSubmit={submit} className="space-y-5">
                <div>
                  <label htmlFor="username" className="field-label">Username</label>
                  <input
                    id="username"
                    className="field"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    autoComplete="username"
                    autoCapitalize="none"
                    spellCheck={false}
                    required
                  />
                </div>
                <div>
                  <label htmlFor="password" className="field-label">Password</label>
                  <input
                    id="password"
                    type="password"
                    className="field"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="current-password"
                    required
                  />
                </div>
                {error && <p role="alert" className="note note-error">{error}</p>}
                <button type="submit" disabled={loading} className="btn btn-primary btn-lg w-full justify-center">
                  {loading ? "Memproses..." : "Masuk"}
                </button>
              </form>
              <p className="mt-6 text-sm text-slate-600">Lupa password? Minta admin untuk menggantinya.</p>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
