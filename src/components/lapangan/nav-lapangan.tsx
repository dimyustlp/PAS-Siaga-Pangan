"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, CircleHelp, Ellipsis, FolderOpen, ListChecks, Newspaper, Radio, Route, X } from "lucide-react";
import { cn } from "@/lib/utils";

type Butir = { href: string; label: string; icon: typeof ListChecks; tepat?: boolean };

const MENU: Butir[] = [
  { href: "/lapangan", label: "Tugas saya", icon: ListChecks, tepat: true },
  { href: "/lapangan/alur", label: "Alur kerja", icon: Route },
  { href: "/berkas", label: "Berkas", icon: FolderOpen },
  { href: "/gelang", label: "Gelang", icon: Radio },
  { href: "/panduan", label: "Panduan", icon: CircleHelp },
  { href: "/pedoman", label: "Pedoman", icon: BookOpen },
  { href: "/berita", label: "Berita", icon: Newspaper },
];

function aktif(path: string, b: Butir) {
  return b.tepat ? path === b.href || (path.startsWith("/lapangan/") && !path.startsWith("/lapangan/alur")) : path === b.href || path.startsWith(b.href + "/");
}

/**
 * Menu Pengawal. Layar lebar: deretan tab di bawah kepala halaman.
 * HP: bilah bawah selebar jempol (4 menu + "Lainnya"), karena Pengawal bekerja satu tangan di lapangan.
 */
export function NavLapangan() {
  const path = usePathname();
  const [lain, setLain] = React.useState(false);
  React.useEffect(() => setLain(false), [path]);
  React.useEffect(() => {
    if (!lain) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setLain(false);
    document.addEventListener("keydown", esc);
    return () => document.removeEventListener("keydown", esc);
  }, [lain]);

  const utama = MENU.slice(0, 4);
  const sisa = MENU.slice(4);
  const sisaAktif = sisa.some((b) => aktif(path, b));

  return (
    <>
      <nav aria-label="Menu Pengawal" className="hidden border-b border-border/60 bg-white/80 backdrop-blur md:block">
        <ul className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-2 py-1.5 sm:px-4">
          {MENU.map((b) => {
            const on = aktif(path, b);
            const Ikon = b.icon;
            return (
              <li key={b.href} className="shrink-0">
                <Link href={b.href} aria-current={on ? "page" : undefined} className={cn("flex min-h-10 items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors", on ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-secondary hover:text-foreground")}>
                  <Ikon className="h-4 w-4" aria-hidden />{b.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {lain && <div className="fixed inset-0 z-30 bg-[rgba(9,16,30,0.35)] md:hidden" onClick={() => setLain(false)} aria-hidden />}
      <div
        id="menu-lain-pengawal"
        hidden={!lain}
        className="nav-bawah fixed inset-x-3 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-40 rounded-2xl border border-border bg-white p-2 shadow-[0_20px_50px_-20px_rgba(9,16,30,0.45)] md:hidden"
      >
        <div className="flex items-center justify-between px-2 pb-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Menu lainnya</p>
          <button type="button" onClick={() => setLain(false)} aria-label="Tutup menu lainnya" className="flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground hover:bg-secondary">
            <X className="h-4 w-4" aria-hidden />
          </button>
        </div>
        <ul className="grid grid-cols-3 gap-1">
          {sisa.map((b) => {
            const Ikon = b.icon;
            const on = aktif(path, b);
            return (
              <li key={b.href}>
                <Link href={b.href} aria-current={on ? "page" : undefined} className={cn("flex min-h-[4.25rem] flex-col items-center justify-center gap-1 rounded-xl text-xs font-medium", on ? "bg-brand-soft text-primary" : "text-ink hover:bg-secondary")}>
                  <Ikon className="h-5 w-5" aria-hidden />{b.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </div>

      <nav aria-label="Menu Pengawal" className="nav-bawah fixed inset-x-0 bottom-0 z-40 border-t border-ink/10 bg-white/95 shadow-[0_-10px_30px_-18px_rgba(9,16,30,0.35)] backdrop-blur-md md:hidden">
        <ul className="grid grid-cols-5">
          {utama.map((b) => {
            const on = aktif(path, b);
            const Ikon = b.icon;
            return (
              <li key={b.href}>
                <Link href={b.href} aria-current={on ? "page" : undefined} className={cn("flex min-h-[3.75rem] flex-col items-center justify-center gap-0.5 text-[0.72rem] font-medium", on ? "text-primary" : "text-muted-foreground")}>
                  <span className={cn("flex h-7 w-12 items-center justify-center rounded-full", on && "bg-brand-soft")}><Ikon className="h-5 w-5" aria-hidden /></span>
                  {b.label.split(" ")[0]}
                </Link>
              </li>
            );
          })}
          <li>
            <button type="button" onClick={() => setLain((v) => !v)} aria-expanded={lain} aria-controls="menu-lain-pengawal" className={cn("flex min-h-[3.75rem] w-full flex-col items-center justify-center gap-0.5 text-[0.72rem] font-medium", sisaAktif || lain ? "text-primary" : "text-muted-foreground")}>
              <span className={cn("flex h-7 w-12 items-center justify-center rounded-full", (sisaAktif || lain) && "bg-brand-soft")}><Ellipsis className="h-5 w-5" aria-hidden /></span>
              Lainnya
            </button>
          </li>
        </ul>
      </nav>
    </>
  );
}
