"use client";

import Link from "next/link";
import * as React from "react";
import { usePathname } from "next/navigation";
import {
  ArrowLeftRight,
  Bell,
  BookOpen,
  CircleHelp,
  ChartColumn,
  ClipboardList,
  Database,
  DatabaseZap,
  FileCheck2,
  FolderOpen,
  Gavel,
  HardDrive,
  LayoutDashboard,
  ListChecks,
  Map as IkonPeta,
  Menu as IkonMenu,
  Search,
  X,
  MapPinned,
  Newspaper,
  Radio,
  ScrollText,
  ShieldAlert,
  Sprout,
  Stamp,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { Role } from "@/lib/rbac";

const ICONS = {
  dasbor: LayoutDashboard,
  kegiatan: ClipboardList,
  keputusan: Gavel,
  tindak: ListChecks,
  evaluasi: ChartColumn,
  risiko: ShieldAlert,
  pedoman: BookOpen,
  panduan: CircleHelp,
  akun: Users,
  wilayah: MapPinned,
  induk: Database,
  audit: ScrollText,
  berkas: FolderOpen,
  gelang: Radio,
  peta: IkonPeta,
  notifikasi: Bell,
  berita: Newspaper,
  pangan: Sprout,
  lalulintas: ArrowLeftRight,
  laporan: FileCheck2,
  drive: HardDrive,
  kop: Stamp,
  sdp: DatabaseZap,
};

type Item = { href: string; label: string; icon: keyof typeof ICONS };

const DASBOR: Item = { href: "/", label: "Dasbor", icon: "dasbor" };
const PANDUAN_PERAN: Item = { href: "/panduan", label: "Panduan peran", icon: "panduan" };
const PETA: Item = { href: "/peta", label: "Peta kegiatan", icon: "peta" };
const RENCANA: Item = { href: "/rencana", label: "Rencana kegiatan", icon: "kegiatan" };
const LAPORAN: Item = { href: "/laporan", label: "Laporan kegiatan", icon: "laporan" };
const EVALUASI: Item = { href: "/evaluasi", label: "Evaluasi", icon: "evaluasi" };
const PENILAIAN: Item = { href: "/penilaian", label: "Penilaian pelaksanaan", icon: "evaluasi" };
const PANGAN: Item = { href: "/pangan", label: "Hasil pangan", icon: "pangan" };
const LALU: Item = { href: "/lalu-lintas", label: "Lalu lintas WBP", icon: "lalulintas" };
const INDUK: Item = { href: "/data-induk", label: "Data induk", icon: "induk" };
const BERKAS: Item = { href: "/berkas", label: "Berkas", icon: "berkas" };
const GELANG: Item = { href: "/gelang", label: "Gelang", icon: "gelang" };
const RISIKO: Item = { href: "/risiko", label: "Risiko & mitigasi", icon: "risiko" };
const BERITA: Item = { href: "/berita", label: "Berita", icon: "berita" };
const PEDOMAN: Item = { href: "/pedoman", label: "Pedoman & SOP", icon: "pedoman" };
const KOP: Item = { href: "/kop-surat", label: "Kop surat UPT", icon: "kop" };
const SDP: Item = { href: "/sdp", label: "Data SDP pangan", icon: "sdp" };
const TINDAK: Item = { href: "/tindak-lanjut", label: "Tindak lanjut", icon: "tindak" };

/** Menu utama tampil langsung di tengah atas; sisanya di "Menu lain" (bisa dicari). */
const MENU: Record<Role, { utama: Item[]; lain: Item[] }> = {
  administrator: {
    utama: [DASBOR, PETA, RENCANA, LAPORAN, EVALUASI, PANGAN, { href: "/akun", label: "Akun", icon: "akun" }],
    lain: [
      PENILAIAN, SDP, LALU, INDUK, BERKAS, GELANG, RISIKO, BERITA, PANDUAN_PERAN, PEDOMAN,
      { href: "/admin/wilayah", label: "UPT & Kanwil", icon: "wilayah" },
      { href: "/admin/drive", label: "Google Drive & batas unggah", icon: "drive" },
      { href: "/admin/gelang", label: "Penerima gelang", icon: "gelang" },
      { href: "/admin/notifikasi", label: "Notifikasi Telegram & latihan", icon: "notifikasi" },
      { href: "/admin/audit", label: "Jejak audit", icon: "audit" },
    ],
  },
  pemantau_pusat: {
    utama: [DASBOR, PETA, RENCANA, LAPORAN, EVALUASI, PANGAN, { href: "/akun", label: "Akun Kanwil & UPT", icon: "akun" }],
    lain: [PENILAIAN, SDP, LALU, INDUK, BERKAS, GELANG, RISIKO, BERITA, PANDUAN_PERAN, PEDOMAN],
  },
  pemantau_kanwil: {
    utama: [DASBOR, PETA, RENCANA, LAPORAN, EVALUASI, PANGAN, { href: "/akun", label: "Akun UPT", icon: "akun" }],
    lain: [PENILAIAN, SDP, LALU, INDUK, BERKAS, GELANG, RISIKO, BERITA, PANDUAN_PERAN, PEDOMAN],
  },
  ka_upt: {
    utama: [DASBOR, RENCANA, LAPORAN, EVALUASI, PANGAN, INDUK],
    lain: [PENILAIAN, SDP, PETA, LALU, BERKAS, GELANG, RISIKO, BERITA, PANDUAN_PERAN, PEDOMAN],
  },
  operator: {
    utama: [DASBOR, { href: "/kegiatan", label: "Kegiatan", icon: "kegiatan" }, RENCANA, LAPORAN, TINDAK, BERKAS, KOP, { href: "/akun", label: "Akun UPT", icon: "akun" }],
    lain: [PENILAIAN, SDP, PETA, LALU, PANGAN, INDUK, GELANG, EVALUASI, RISIKO, BERITA, PANDUAN_PERAN, PEDOMAN],
  },
  kepala_pengamanan: {
    utama: [DASBOR, { href: "/keputusan", label: "Keputusan", icon: "keputusan" }, RENCANA, LAPORAN, TINDAK, EVALUASI, GELANG],
    lain: [PENILAIAN, SDP, PETA, LALU, PANGAN, INDUK, BERKAS, RISIKO, BERITA, PANDUAN_PERAN, PEDOMAN],
  },
  pengawal: {
    utama: [{ href: "/lapangan", label: "Tugas lapangan", icon: "kegiatan" }, BERKAS, GELANG, BERITA, PANDUAN_PERAN, PEDOMAN],
    lain: [],
  },
};

export function aktif(pathname: string, href: string) {
  return href === "/" ? pathname === "/" || pathname.startsWith("/sesi") : pathname === href || pathname.startsWith(href + "/");
}

function Butir({ item, pathname }: { item: Item; pathname: string }) {
  const Icon = ICONS[item.icon];
  const on = aktif(pathname, item.href);
  return (
    <li>
      <Link
        href={item.href}
        aria-current={on ? "page" : undefined}
        className={cn(
          "group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-[0.95rem] font-medium transition-[background-color,color] duration-200",
          on ? "bg-white/[0.13] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]" : "text-[#B7E4C7] hover:bg-white/[0.06] hover:text-white"
        )}
      >
        <span
          className={cn("absolute bottom-2 left-0 top-2 w-[3px] rounded-full bg-[#D97706] transition-opacity duration-300", on ? "opacity-100" : "opacity-0")}
          aria-hidden
        />
        <Icon className={cn("h-[1.15rem] w-[1.15rem] shrink-0 transition-colors", on ? "text-[#FBBF24]" : "text-[#95D5B2] group-hover:text-[#B7E4C7]")} aria-hidden />
        <span className="min-w-0 truncate">{item.label}</span>
      </Link>
    </li>
  );
}

/** Judul halaman yang sedang dibuka, dari menu peran (dipakai di bilah atas HP). */
export function judulHalaman(role: Role, pathname: string) {
  const { utama, lain } = MENU[role];
  const semua = [...utama, ...lain].sort((a, b) => b.href.length - a.href.length);
  if (pathname.startsWith("/sesi")) return "Rincian sesi";
  return semua.find((m) => m.href !== "/" && aktif(pathname, m.href))?.label ?? (pathname === "/" ? "Dasbor" : null);
}

/** Menu samping bergaya Trans-Siber: kelompok "Menu utama" dan "Lainnya", dengan kotak cari bila menu panjang. */
export function NavLinks({ role }: { role: Role }) {
  const pathname = usePathname();
  const { utama, lain } = MENU[role];
  const [kata, setKata] = React.useState("");
  const banyak = utama.length + lain.length > 10;
  const k = kata.trim().toLowerCase();
  const cocok = (m: Item) => !k || m.label.toLowerCase().includes(k);
  const u = utama.filter(cocok);
  const l = lain.filter(cocok);
  React.useEffect(() => setKata(""), [pathname]);
  return (
    <nav className="min-h-0 flex-1 overflow-y-auto px-3 py-4 [scrollbar-color:rgba(255,255,255,0.18)_transparent] [scrollbar-width:thin]" aria-label="Menu utama">
      {banyak && (
        <label className="mb-4 flex items-center gap-2 rounded-xl border border-white/12 bg-white/[0.06] px-3 py-2 focus-within:border-white/30 focus-within:bg-white/[0.1]">
          <Search className="h-4 w-4 shrink-0 text-[#95D5B2]" aria-hidden />
          <input
            value={kata}
            onChange={(e) => setKata(e.target.value)}
            placeholder="Cari menu…"
            aria-label="Cari menu"
            className="w-full bg-transparent text-sm text-white placeholder:text-[#95D5B2]/80 outline-none"
          />
          {kata && (
            <button type="button" onClick={() => setKata("")} aria-label="Hapus pencarian menu" className="-my-1 flex h-8 w-8 items-center justify-center rounded text-white/70 hover:text-white">
              <X className="h-4 w-4" aria-hidden />
            </button>
          )}
        </label>
      )}
      {u.length > 0 && (
        <>
          <p className="px-3 pb-2 font-mono text-[0.7rem] font-medium uppercase tracking-[0.2em] text-[#95D5B2]">Menu utama</p>
          <ul className="space-y-0.5">
            {u.map((item) => <Butir key={item.href} item={item} pathname={pathname} />)}
          </ul>
        </>
      )}
      {l.length > 0 && (
        <>
          <p className="mt-5 px-3 pb-2 font-mono text-[0.7rem] font-medium uppercase tracking-[0.2em] text-[#95D5B2]">Lainnya</p>
          <ul className="space-y-0.5">
            {l.map((item) => <Butir key={item.href} item={item} pathname={pathname} />)}
          </ul>
        </>
      )}
      {u.length + l.length === 0 && <p className="px-3 text-sm text-[#B7E4C7]">Menu “{kata}” tidak ditemukan.</p>}
    </nav>
  );
}

/** Bilah bawah di HP: empat menu utama peran + tombol "Menu" yang membuka laci. */
export function NavBawah({ role, onMenu, menuTerbuka }: { role: Role; onMenu: () => void; menuTerbuka: boolean }) {
  const pathname = usePathname();
  const pilihan = MENU[role].utama.slice(0, 4);
  const adaYangAktif = pilihan.some((m) => aktif(pathname, m.href));
  return (
    <nav aria-label="Menu cepat" className="nav-bawah no-print fixed inset-x-0 bottom-0 z-30 border-t border-ink/10 bg-white/95 shadow-[0_-10px_30px_-18px_rgba(9,16,30,0.35)] backdrop-blur-md lg:hidden">
      <ul className="mx-auto grid max-w-lg grid-cols-5">
        {pilihan.map((m) => {
          const Icon = ICONS[m.icon];
          const on = aktif(pathname, m.href);
          return (
            <li key={m.href}>
              <Link
                href={m.href}
                aria-current={on ? "page" : undefined}
                className={cn("flex min-h-[3.5rem] flex-col items-center justify-center gap-0.5 px-1 text-[0.7rem] font-medium leading-tight transition-colors", on ? "text-primary" : "text-muted-foreground hover:text-ink")}
              >
                <span className={cn("flex h-7 w-12 items-center justify-center rounded-full transition-colors", on && "bg-brand-soft")}>
                  <Icon className="h-[1.15rem] w-[1.15rem]" aria-hidden />
                </span>
                <span className="w-full truncate text-center">{m.label.split(" ")[0]}</span>
              </Link>
            </li>
          );
        })}
        <li>
          <button
            type="button"
            onClick={onMenu}
            aria-expanded={menuTerbuka}
            aria-controls="menu-samping"
            className={cn("flex min-h-[3.5rem] w-full flex-col items-center justify-center gap-0.5 px-1 text-[0.7rem] font-medium leading-tight", !adaYangAktif ? "text-primary" : "text-muted-foreground")}
          >
            <span className={cn("flex h-7 w-12 items-center justify-center rounded-full", !adaYangAktif && "bg-brand-soft")}>
              <IkonMenu className="h-[1.15rem] w-[1.15rem]" aria-hidden />
            </span>
            Menu
          </button>
        </li>
      </ul>
    </nav>
  );
}
