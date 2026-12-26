import {
  Anchor, Banknote, Boxes, CalendarDays, ClipboardList, FileText, Fingerprint, LayoutGrid,
  Package, Ship, Users, Warehouse, Wrench, type LucideIcon,
} from "lucide-react";

// Didaftar satu per satu, bukan `import * as Icons`: cara lama ikut mengirim ribuan ikon ke
// browser. App baru dengan ikon di luar daftar tetap tampil, memakai LayoutGrid.
const ICONS: Record<string, LucideIcon> = {
  Anchor, Banknote, Boxes, CalendarDays, ClipboardList, FileText, Fingerprint, LayoutGrid,
  Package, Ship, Users, Warehouse, Wrench,
};

export default function AppIcon({ name }: { name: string }) {
  const Icon = ICONS[name] ?? LayoutGrid;
  return <Icon size={26} strokeWidth={1.75} aria-hidden="true" />;
}
