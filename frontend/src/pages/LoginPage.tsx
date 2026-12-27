import { useLayoutEffect, useRef, useState } from "react";
import { api, type AuthUser, prefetchApps, setStoredAuth } from "../lib/api";
import DockScene from "../components/DockScene";
import ThumbsUpHand from "../components/ThumbsUpHand";
import logoFull from "../assets/logo-full.png";

type Props = { onLogin: (user: AuthUser) => void; notice?: string };

// Lama adegan sesudah login, sedikit lebih lama dari gerak terakhirnya di index.css (.login-leaving).
// Dibuat pendek: orang login beberapa kali sehari, jadi tidak boleh terasa menunggu.
const WELCOME_MS = 2250;
const WELCOME_REDUCED_MS = 900;

// Melebarkan gambar dock dari tempatnya di halaman login jadi selayar penuh, dalam satu gerakan
// kamera. CSS-nya langsung memasang posisi akhir; di sini gambarnya digeser mundur ke posisi
// awal lalu dilepas, supaya yang bergerak cuma transform dan clip-path (ringan di HP murah).
const EXPAND = { duration: 550, easing: "cubic-bezier(0.6, 0, 0.2, 1)" };

function expandScene(stage: HTMLElement, from: { stage: DOMRect; dock: DOMRect }) {
  const dock = stage.querySelector<HTMLElement>(".dock-frame")!;
  const to = dock.getBoundingClientRect();
  const full = stage.getBoundingClientRect();
  const right = Math.max(0, full.right - from.stage.right);
  const bottom = Math.max(0, full.bottom - from.stage.bottom);
  stage.animate([{ clipPath: `inset(0 ${right}px ${bottom}px 0)` }, { clipPath: "inset(0 0 0 0)" }], EXPAND);
  dock.animate(
    [
      {
        transform: `translate(${from.dock.left - to.left}px, ${from.dock.top - to.top}px) scale(${from.dock.width / to.width})`,
      },
      { transform: "none" },
    ],
    EXPAND,
  );
}

// HP yang lambat bisa baru mulai menggambar sesudah jamnya jalan. Tunggu layarnya benar-benar
// selesai memudar, tapi jangan sampai menahan orang kalau animasinya macet.
function fadeDone(stage: HTMLElement | null) {
  const running = stage?.getAnimations().map((a) => a.finished) ?? [];
  return Promise.race([Promise.allSettled(running), new Promise((r) => setTimeout(r, 800))]);
}

export default function LoginPage({ onLogin, notice }: Props) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [welcome, setWelcome] = useState("");
  const stageRef = useRef<HTMLDivElement>(null);
  const before = useRef<{ stage: DOMRect; dock: DOMRect } | null>(null);

  useLayoutEffect(() => {
    if (welcome && before.current && stageRef.current) expandScene(stageRef.current, before.current);
  }, [welcome]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await api.login(username, password);
      // Tutup keyboard HP supaya gambar dan jempolnya kelihatan.
      (document.activeElement as HTMLElement | null)?.blur();
      const user = { token: res.access_token, username: res.username, role: res.role };
      // Disimpan sebelum animasinya, supaya memuat ulang di tengah animasi tidak minta login lagi.
      setStoredAuth(user);
      prefetchApps(user.token);
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const stage = stageRef.current;
      if (stage && !reduced) {
        before.current = {
          stage: stage.getBoundingClientRect(),
          dock: stage.querySelector(".dock-frame")!.getBoundingClientRect(),
        };
      }
      setWelcome(res.username);
      await new Promise((r) => setTimeout(r, reduced ? WELCOME_REDUCED_MS : WELCOME_MS));
      await fadeDone(stage);
      // Baru digulir ke atas di sini: kalau di awal, halamannya melompat sebelum gambarnya melebar.
      window.scrollTo(0, 0);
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
        <div ref={stageRef} className="login-stage">
          <p className="login-headline font-display">Satu kali masuk untuk semua aplikasi Dukuh Raya</p>
          {/* Wadahnya selalu ada: pembaca layar cuma membacakan perubahan di dalam role="status". */}
          <div role="status">
            {welcome && (
              <p className="login-welcome font-display">
                Selamat datang, <span className={welcome.length > 12 ? "is-long" : undefined}>{welcome}</span>
              </p>
            )}
          </div>
          <div className="dock-frame">
            <DockScene depart={welcome !== ""} />
          </div>
          {welcome && <ThumbsUpHand />}
        </div>
      </div>

      <main className="login-form">
        <div className="w-full max-w-sm">
          <img src={logoFull} alt="PT Dukuh Raya Shipyard" className="mb-8 h-12 w-auto sm:h-14" />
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
        </div>
      </main>
    </div>
  );
}
