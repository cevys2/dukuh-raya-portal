import { useCallback, useEffect, useState } from "react";
import { ChevronRight, LogOut } from "lucide-react";
import { api, type AuthUser, type PortalApp } from "../lib/api";
import AdminPanel from "../components/AdminPanel";
import AppIcon from "../components/AppIcon";
import logoFull from "../assets/logo-full.png";

type Props = { auth: AuthUser; onLogout: () => void };
type Tab = "apps" | "admin";

export default function DashboardPage({ auth, onLogout }: Props) {
  const [tab, setTab] = useState<Tab>("apps");
  const [apps, setApps] = useState<PortalApp[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const isAdmin = auth.role === "admin";

  const load = useCallback(() => {
    setLoading(true);
    setError("");
    api
      .myApps(auth.token)
      .then(setApps)
      .catch((err) => setError(err instanceof Error ? err.message : "Gagal memuat daftar aplikasi"))
      .finally(() => setLoading(false));
  }, [auth.token]);

  useEffect(load, [load]);

  return (
    <div className="min-h-screen">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-6 px-4 sm:px-6">
          <img src={logoFull} alt="PT Dukuh Raya Shipyard" className="my-4 h-9 w-auto" />
          {isAdmin && (
            <nav aria-label="Menu utama" className="order-last flex w-full gap-6 sm:order-none sm:w-auto">
              <button type="button" className="tab" aria-current={tab === "apps" ? "page" : undefined} onClick={() => setTab("apps")}>
                Aplikasi
              </button>
              <button type="button" className="tab" aria-current={tab === "admin" ? "page" : undefined} onClick={() => setTab("admin")}>
                Kelola akses
              </button>
            </nav>
          )}
          <button type="button" onClick={onLogout} className="btn btn-secondary btn-md ml-auto">
            <LogOut size={16} aria-hidden="true" />
            Keluar
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
        {tab === "admin" && isAdmin ? (
          <AdminPanel auth={auth} />
        ) : (
          <>
            <h1 className="page-title">Halo, {auth.username}</h1>
            <p className="mb-8 mt-1 text-slate-600">Mau buka aplikasi yang mana?</p>

            {loading && <p role="status" className="text-slate-600">Memuat aplikasi...</p>}
            {error && (
              <div role="alert" className="note note-error flex flex-wrap items-center justify-between gap-3">
                <span>{error}</span>
                <button type="button" onClick={load} className="btn btn-secondary btn-md">Coba lagi</button>
              </div>
            )}

            {!loading && !error && apps.length === 0 && (
              <p className="note note-info">Belum ada aplikasi untuk akunmu. Hubungi admin supaya dibukakan aksesnya.</p>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              {!error && apps.map((app) => (
                <a
                  key={app.id}
                  href={`${app.base_url}#token=${encodeURIComponent(auth.token)}`}
                  className="app-card"
                >
                  <span className="app-card-icon">
                    <AppIcon name={app.icon} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="font-display block text-lg font-semibold" style={{ color: "var(--ink)" }}>
                      {app.name}
                    </span>
                    {app.description && <span className="mt-0.5 block text-sm text-slate-600">{app.description}</span>}
                  </span>
                  <ChevronRight size={20} className="shrink-0 text-slate-400" aria-hidden="true" />
                </a>
              ))}
            </div>
          </>
        )}
      </main>
    </div>
  );
}
