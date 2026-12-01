"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { Logo } from "@/components/layout/logo";
import { NavBawah, judulHalaman } from "@/components/layout/nav-links";
import type { Role } from "@/lib/rbac";
import { cn } from "@/lib/utils";

/**
 * Kerangka panel samping. Di layar lebar panel selalu tampak; di HP ia berupa laci yang dibuka
 * dari tombol menu di bilah atas atau tombol "Menu" di bilah bawah. Isi panel dikirim dari server sebagai `children`.
 */
export function KerangkaSamping({ kelas, role, children }: { kelas: string; role: Role; children: React.ReactNode }) {
  const pathname = usePathname();
  const [buka, setBuka] = React.useState(false);
  const [hp, setHp] = React.useState(false);
  const laci = React.useRef<HTMLElement>(null);
  const tombolTutup = React.useRef<HTMLButtonElement>(null);
  const asal = React.useRef<HTMLElement | null>(null);
  const judul = judulHalaman(role, pathname);

  React.useEffect(() => setBuka(false), [pathname]);

  // Laci yang tertutup di HP tidak boleh bisa dijangkau tombol Tab / pembaca layar.
  React.useEffect(() => {
    const mq = window.matchMedia("(max-width: 1023.98px)");
    const ubah = () => setHp(mq.matches);
    ubah();
    mq.addEventListener("change", ubah);
    return () => mq.removeEventListener("change", ubah);
  }, []);

  React.useEffect(() => {
    if (!buka) return;
    asal.current = document.activeElement as HTMLElement | null;
    tombolTutup.current?.focus();
    const tekan = (e: KeyboardEvent) => {
      if (e.key === "Escape") setBuka(false);
      // Jaga fokus tetap di dalam laci selama terbuka.
      if (e.key === "Tab" && laci.current) {
        const fokus = laci.current.querySelectorAll<HTMLElement>("a[href], button:not([disabled]), input");
        if (fokus.length === 0) return;
        const awal = fokus[0];
        const akhir = fokus[fokus.length - 1];
        if (e.shiftKey && document.activeElement === awal) {
          e.preventDefault();
          akhir.focus();
        } else if (!e.shiftKey && document.activeElement === akhir) {
          e.preventDefault();
          awal.focus();
        }
      }
    };
    document.addEventListener("keydown", tekan);
    const awalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", tekan);
      document.body.style.overflow = awalOverflow;
      asal.current?.focus?.();
    };
  }, [buka]);

  return (
    <>
      <a href="#isi-utama" className="lewati">Lewati ke isi utama</a>

      <div className={cn("no-print sticky top-0 z-40 flex items-center gap-3 border-b border-white/10 px-3 py-2 text-white lg:hidden", kelas)}>
        <button
          type="button"
          onClick={() => setBuka(true)}
          aria-label="Buka menu"
          aria-expanded={buka}
          aria-controls="menu-samping"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-white/[0.07] transition-colors active:scale-95 hover:bg-white/[0.14]"
        >
          <Menu className="h-5 w-5" aria-hidden />
        </button>
        <Link href="/" className="flex min-w-0 items-center gap-2.5" aria-label="PAS-SIAGA Pangan, ke dasbor">
          <Logo kecil />
          <span className="min-w-0 leading-tight">
            <span className="block text-[0.95rem] font-bold tracking-tight">
              PAS-SIAGA <span className="text-[#FBBF24]">PANGAN</span>
            </span>
            {judul && <span className="block truncate text-[0.75rem] text-[#B7E4C7]">{judul}</span>}
          </span>
        </Link>
      </div>

      <div
        onClick={() => setBuka(false)}
        aria-hidden
        className={cn("no-print fixed inset-0 z-40 bg-[rgba(9,16,30,0.5)] transition-opacity duration-300 lg:hidden", buka ? "opacity-100" : "pointer-events-none opacity-0")}
      />

      <aside
        id="menu-samping"
        ref={laci}
        aria-label="Panel menu"
        inert={hp && !buka ? true : undefined}
        className={cn(
          "no-print fixed inset-y-0 left-0 z-50 flex w-[18rem] max-w-[86vw] flex-col border-r border-white/[0.06] text-white shadow-[0_0_40px_rgba(9,16,30,0.35)] transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] lg:w-[248px] lg:translate-x-0 lg:shadow-none",
          kelas,
          buka ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <button
          ref={tombolTutup}
          type="button"
          onClick={() => setBuka(false)}
          aria-label="Tutup menu"
          className="absolute right-3 top-3 flex h-10 w-10 items-center justify-center rounded-lg text-white/70 transition-colors hover:bg-white/10 hover:text-white lg:hidden"
        >
          <X className="h-5 w-5" aria-hidden />
        </button>
        {children}
      </aside>

      <NavBawah role={role} onMenu={() => setBuka(true)} menuTerbuka={buka} />
    </>
  );
}
