import { useEffect, useRef, type ReactNode } from "react";

type Props = {
  title: string;
  submitLabel: string;
  danger?: boolean;
  busy: boolean;
  error: string;
  onSubmit: () => void;
  onClose: () => void;
  children: ReactNode;
};

// <dialog> bawaan browser: Esc menutup, Enter menyimpan, dan Tab tidak lari ke halaman di
// belakangnya. Pesan gagal tampil di dalam kotaknya, bukan di atas halaman.
export default function Dialog({ title, submitLabel, danger, busy, error, onSubmit, onClose, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (el && !el.open) el.showModal();
  }, []);

  return (
    <dialog ref={ref} className="dialog" aria-labelledby="dialog-title" onClose={onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!busy) onSubmit();
        }}
      >
        <h2 id="dialog-title" className="font-display text-xl font-semibold" style={{ color: "var(--ink)" }}>{title}</h2>
        <div className="mt-4 space-y-4">{children}</div>
        {error && <p role="alert" className="note note-error mt-4">{error}</p>}
        <div className="mt-6 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="btn btn-secondary btn-md">Batal</button>
          <button type="submit" disabled={busy} className={`btn btn-md ${danger ? "btn-danger-solid" : "btn-primary"}`}>
            {busy ? "Menyimpan..." : submitLabel}
          </button>
        </div>
      </form>
    </dialog>
  );
}
