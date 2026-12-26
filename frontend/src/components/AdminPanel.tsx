import { useCallback, useEffect, useState } from "react";
import { KeyRound, Plus, Trash2, UserPlus } from "lucide-react";
import { api, type AccessGrant, type AuthUser, type PortalApp, type PortalUser } from "../lib/api";
import Dialog from "./Dialog";

type Props = { auth: AuthUser };

type Open =
  | { kind: "addUser" }
  | { kind: "addApp" }
  | { kind: "reset"; username: string }
  | { kind: "delete"; username: string }
  | { kind: "revoke"; username: string; app: PortalApp };

const EMPTY_USER = { username: "", password: "", role: "user" as "user" | "admin" };
const EMPTY_APP = { key: "", name: "", description: "", icon: "LayoutGrid", base_url: "" };

export default function AdminPanel({ auth }: Props) {
  const [users, setUsers] = useState<PortalUser[]>([]);
  const [apps, setApps] = useState<PortalApp[]>([]);
  const [grants, setGrants] = useState<AccessGrant[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "failed">("loading");
  const [error, setError] = useState("");
  const [done, setDone] = useState("");
  const [busy, setBusy] = useState(false);

  const [open, setOpen] = useState<Open | null>(null);
  const [dialogError, setDialogError] = useState("");
  const [newUser, setNewUser] = useState(EMPTY_USER);
  const [newApp, setNewApp] = useState(EMPTY_APP);
  const [resetPassword, setResetPassword] = useState("");

  const load = useCallback(async () => {
    const [u, a, g] = await Promise.all([
      api.listUsers(auth.token),
      api.listAllApps(auth.token),
      api.listAccess(auth.token),
    ]);
    setUsers(u);
    setApps(a);
    setGrants(g);
  }, [auth.token]);

  const firstLoad = useCallback(() => {
    setStatus("loading");
    setError("");
    load()
      .then(() => setStatus("ready"))
      .catch((e) => {
        setError(e instanceof Error ? e.message : "Gagal memuat data");
        setStatus("failed");
      });
  }, [load]);

  useEffect(firstLoad, [firstLoad]);

  function openDialog(next: Open) {
    setDialogError("");
    setDone("");
    setNewUser(EMPTY_USER);
    setNewApp(EMPTY_APP);
    setResetPassword("");
    setOpen(next);
  }

  /** Jalankan satu perubahan, muat ulang datanya, lalu beri tahu hasilnya. */
  async function run(action: () => Promise<unknown>, message: string, onError: (m: string) => void) {
    setBusy(true);
    setDone("");
    onError("");
    try {
      await action();
    } catch (e) {
      onError(e instanceof Error ? e.message : "Gagal menyimpan");
      setBusy(false);
      return;
    }
    setOpen(null);
    setDone(message);
    // Perubahannya sudah tersimpan; kalau muat ulangnya yang gagal, jangan bilang gagal simpan.
    await load().catch(() => setError("Perubahan tersimpan, tapi daftarnya gagal dimuat ulang. Buka lagi halaman ini."));
    setBusy(false);
  }

  function submitDialog() {
    if (!open) return;
    if (open.kind === "addUser") {
      const body = { ...newUser, username: newUser.username.trim() };
      void run(() => api.createUser(auth.token, body), `Akun ${body.username} sudah dibuat.`, setDialogError);
    } else if (open.kind === "addApp") {
      void run(
        () => api.createApp(auth.token, { ...newApp, sort_order: apps.length }),
        `${newApp.name} sudah ditambahkan.`,
        setDialogError,
      );
    } else if (open.kind === "reset") {
      void run(
        () => api.changePassword(auth.token, open.username, resetPassword),
        `Password ${open.username} sudah diganti.`,
        setDialogError,
      );
    } else if (open.kind === "delete") {
      void run(() => api.deleteUser(auth.token, open.username), `Akun ${open.username} sudah dihapus.`, setDialogError);
    } else {
      void run(
        () => api.revokeAccess(auth.token, { username: open.username, app_id: open.app.id }),
        `Akses ${open.username} ke ${open.app.name} sudah dicabut.`,
        setDialogError,
      );
    }
  }

  function toggleAccess(username: string, app: PortalApp, has: boolean) {
    if (has) {
      openDialog({ kind: "revoke", username, app });
      return;
    }
    setError("");
    void run(
      () => api.grantAccess(auth.token, { username, app_id: app.id, role: "user" }),
      `${username} sekarang bisa membuka ${app.name}.`,
      setError,
    );
  }

  const has = (username: string, appId: number) => grants.some((g) => g.username === username && g.app_id === appId);

  return (
    <>
      <h1 className="page-title">Kelola akses</h1>
      <p className="mt-1 text-slate-600">Atur siapa yang bisa masuk dan aplikasi apa yang tampil di Portal mereka.</p>

      <div aria-live="polite" className="mt-6">
        {done && <p className="note note-ok">{done}</p>}
      </div>
      {error && (
        <div role="alert" className="note note-error mt-3 flex flex-wrap items-center justify-between gap-3">
          <span>{error}</span>
          {status === "failed" && (
            <button type="button" onClick={firstLoad} className="btn btn-secondary btn-md">Coba lagi</button>
          )}
        </div>
      )}
      {status === "loading" && <p role="status" className="text-slate-600">Memuat...</p>}

      {status === "ready" && (
        <>
          <section className="mt-6" aria-labelledby="judul-akun">
            <div className="mb-3 flex items-center justify-between gap-4">
              <h2 id="judul-akun" className="section-title">Akun</h2>
              <button type="button" onClick={() => openDialog({ kind: "addUser" })} className="btn btn-primary btn-md">
                <UserPlus size={16} aria-hidden="true" />
                Tambah akun
              </button>
            </div>
            <ul className="list">
              {users.map((u) => (
                <li key={u.id} className="list-row flex flex-col gap-1 sm:grid sm:gap-6 sm:grid-cols-[10rem_1fr_auto] sm:items-center">
                  <span className="break-words font-semibold text-slate-900">
                    {u.username}
                    {u.username === auth.username && <span className="font-normal text-slate-600"> (kamu)</span>}
                  </span>
                  {u.role === "admin" ? (
                    <span className="text-sm text-slate-600">Admin, bisa membuka semua aplikasi</span>
                  ) : (
                    <div role="group" aria-label={`Aplikasi untuk ${u.username}`} className="flex flex-wrap gap-x-5">
                      {apps.map((a) => (
                        <label key={a.id} className="check">
                          <input
                            type="checkbox"
                            checked={has(u.username, a.id)}
                            disabled={busy}
                            onChange={() => toggleAccess(u.username, a, has(u.username, a.id))}
                          />
                          {a.name}
                        </label>
                      ))}
                    </div>
                  )}
                  <div className="-ml-3 flex flex-wrap sm:ml-0 sm:justify-end">
                    <button type="button" onClick={() => openDialog({ kind: "reset", username: u.username })} className="btn btn-ghost btn-md">
                      <KeyRound size={16} aria-hidden="true" />
                      Ganti password
                    </button>
                    {u.username !== "admin" && u.username !== auth.username && (
                      <button
                        type="button"
                        onClick={() => openDialog({ kind: "delete", username: u.username })}
                        className="btn btn-ghost-danger btn-md"
                        aria-label={`Hapus akun ${u.username}`}
                      >
                        <Trash2 size={16} aria-hidden="true" />
                        Hapus
                      </button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </section>

          <section className="mt-12" aria-labelledby="judul-aplikasi">
            <div className="mb-3 flex items-center justify-between gap-4">
              <h2 id="judul-aplikasi" className="section-title">Aplikasi</h2>
              <button type="button" onClick={() => openDialog({ kind: "addApp" })} className="btn btn-secondary btn-md">
                <Plus size={16} aria-hidden="true" />
                Tambah aplikasi
              </button>
            </div>
            <ul className="list">
              {apps.map((a) => (
                <li key={a.id} className="list-row flex flex-col gap-1 sm:grid sm:gap-6 sm:grid-cols-[15rem_1fr] sm:items-center">
                  <span className="font-semibold text-slate-900">
                    {a.name}
                    {!a.is_active && <span className="font-normal text-slate-600"> (tidak aktif)</span>}
                  </span>
                  <span className="break-all text-sm text-slate-600">{a.base_url}</span>
                </li>
              ))}
            </ul>
          </section>
        </>
      )}

      {open?.kind === "addUser" && (
        <Dialog title="Tambah akun" submitLabel="Simpan akun" busy={busy} error={dialogError} onSubmit={submitDialog} onClose={() => setOpen(null)}>
          <label className="field-label">
            Username
            <input className="field mt-1.5" value={newUser.username} onChange={(e) => setNewUser((u) => ({ ...u, username: e.target.value }))} autoCapitalize="none" autoComplete="off" required minLength={2} maxLength={50} />
          </label>
          <label className="field-label">
            Password (minimal 4 karakter)
            <input type="password" className="field mt-1.5" value={newUser.password} onChange={(e) => setNewUser((u) => ({ ...u, password: e.target.value }))} autoComplete="new-password" required minLength={4} />
          </label>
          <label className="field-label">
            Jenis akun
            <select className="field mt-1.5" value={newUser.role} onChange={(e) => setNewUser((u) => ({ ...u, role: e.target.value as "user" | "admin" }))}>
              <option value="user">Pengguna: hanya aplikasi yang dicentang</option>
              <option value="admin">Admin: semua aplikasi</option>
            </select>
          </label>
        </Dialog>
      )}

      {open?.kind === "addApp" && (
        <Dialog title="Tambah aplikasi" submitLabel="Simpan aplikasi" busy={busy} error={dialogError} onSubmit={submitDialog} onClose={() => setOpen(null)}>
          <label className="field-label">
            Nama
            <input className="field mt-1.5" value={newApp.name} onChange={(e) => setNewApp((a) => ({ ...a, name: e.target.value }))} required maxLength={100} />
          </label>
          <label className="field-label">
            Alamat aplikasi
            <input type="url" className="field mt-1.5" placeholder="https://..." value={newApp.base_url} onChange={(e) => setNewApp((a) => ({ ...a, base_url: e.target.value }))} required />
          </label>
          <label className="field-label">
            Kode (huruf kecil, angka, dan tanda hubung)
            <input className="field mt-1.5" placeholder="dukuh-raya-hr" value={newApp.key} onChange={(e) => setNewApp((a) => ({ ...a, key: e.target.value }))} autoCapitalize="none" required maxLength={50} pattern="[a-z0-9\-]+" title="Huruf kecil, angka, dan tanda hubung saja" />
          </label>
          <label className="field-label">
            Keterangan (opsional)
            <input className="field mt-1.5" value={newApp.description} onChange={(e) => setNewApp((a) => ({ ...a, description: e.target.value }))} />
          </label>
        </Dialog>
      )}

      {open?.kind === "reset" && (
        <Dialog title={`Ganti password ${open.username}`} submitLabel="Ganti password" busy={busy} error={dialogError} onSubmit={submitDialog} onClose={() => setOpen(null)}>
          <label className="field-label">
            Password baru (minimal 4 karakter)
            <input type="password" className="field mt-1.5" value={resetPassword} onChange={(e) => setResetPassword(e.target.value)} autoComplete="new-password" required minLength={4} />
          </label>
        </Dialog>
      )}

      {open?.kind === "delete" && (
        <Dialog danger title={`Hapus akun ${open.username}?`} submitLabel="Hapus akun" busy={busy} error={dialogError} onSubmit={submitDialog} onClose={() => setOpen(null)}>
          <p className="text-slate-700">Akun dan semua aksesnya dihapus. Ini tidak bisa dibatalkan.</p>
        </Dialog>
      )}

      {open?.kind === "revoke" && (
        <Dialog danger title={`Cabut akses ${open.username}?`} submitLabel="Cabut akses" busy={busy} error={dialogError} onSubmit={submitDialog} onClose={() => setOpen(null)}>
          <p className="text-slate-700">{open.app.name} tidak lagi tampil di Portal {open.username}. Kamu bisa mencentangnya lagi kapan saja.</p>
        </Dialog>
      )}
    </>
  );
}
