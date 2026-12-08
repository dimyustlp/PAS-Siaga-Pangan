import * as React from "react";
import { cn } from "@/lib/utils";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { Label } from "@/components/ui/label";

export const Textarea = React.forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(
  ({ className, ...props }, ref) => (
    <textarea
      ref={ref}
      className={cn(
        "flex min-h-20 w-full rounded-lg border border-input bg-white px-3.5 py-2 transition-[border-color,box-shadow] duration-300 text-base placeholder:text-muted-foreground/70 focus-visible:outline-none focus-visible:border-ring focus-visible:ring-4 focus-visible:ring-ring/20 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm",
        className
      )}
      {...props}
    />
  )
);
Textarea.displayName = "Textarea";

// Pilihan yang bisa dicari (lihat select-cari.tsx). Diekspor ulang agar semua halaman otomatis memakainya.
export { Select } from "@/components/ui/select-cari";

/**
 * Label + isian + petunjuk. Tanda * muncul otomatis bila isian di dalamnya `required` (lihat .isian di globals.css).
 * `galat` menampilkan pesan salah tepat di bawah isian.
 */
export function Field({
  label,
  htmlFor,
  hint,
  galat,
  className,
  children,
}: {
  label: string;
  htmlFor?: string;
  hint?: string;
  galat?: string | null;
  className?: string;
  children: React.ReactNode;
}) {
  const idPetunjuk = htmlFor ? `${htmlFor}-petunjuk` : undefined;
  // Label lama yang menulis "*" sendiri: bintangnya dilepas dan diganti tanda otomatis agar tidak muncul dua kali.
  const wajibManual = /\s*\*\s*$/.test(label);
  const teks = wajibManual ? label.replace(/\s*\*\s*$/, "") : label;
  return (
    <div className={cn("isian space-y-1.5", wajibManual && "isian-wajib", className)} data-galat={galat ? "" : undefined}>
      <Label htmlFor={htmlFor}>{teks}</Label>
      {children}
      {galat ? (
        <p id={idPetunjuk} role="alert" className="text-xs font-medium text-[hsl(0_70%_40%)]">{galat}</p>
      ) : (
        hint && <p id={idPetunjuk} className="text-xs leading-relaxed text-muted-foreground">{hint}</p>
      )}
    </div>
  );
}

/** Keadaan kosong yang memberi arah: ikon, pesan, dan (opsional) tombol tindakan. */
export function Kosong({ ikon: Ikon, judul, children, aksi, className }: { ikon?: React.ComponentType<{ className?: string }>; judul: string; children?: React.ReactNode; aksi?: React.ReactNode; className?: string }) {
  return (
    <div className={cn("flex flex-col items-center gap-2 rounded-2xl border border-dashed border-ink/15 bg-white/60 px-5 py-8 text-center", className)}>
      {Ikon && (
        <span className="mb-1 flex h-11 w-11 items-center justify-center rounded-full bg-brand-soft text-primary">
          <Ikon className="h-5 w-5" aria-hidden />
        </span>
      )}
      <p className="font-semibold text-ink">{judul}</p>
      {children && <div className="max-w-[52ch] text-sm leading-relaxed text-muted-foreground">{children}</div>}
      {aksi && <div className="mt-2 flex flex-wrap justify-center gap-2">{aksi}</div>}
    </div>
  );
}

const TONE = {
  info: "border-primary/25 bg-primary/5 text-foreground",
  waspada: "border-status-kuning/40 bg-status-kuning/15 text-[hsl(32_90%_26%)]",
  bahaya: "border-destructive/40 bg-destructive/10 text-[hsl(0_70%_38%)]",
  sukses: "border-status-hijau/40 bg-status-hijau/10 text-[hsl(152_70%_22%)]",
} as const;

export function Alert({ tone = "info", children, className }: { tone?: keyof typeof TONE; children: React.ReactNode; className?: string }) {
  return (
    <div role={tone === "bahaya" ? "alert" : "status"} className={cn("rounded-xl border px-3.5 py-2.5 text-sm", TONE[tone], className)}>
      {children}
    </div>
  );
}

const PILL = {
  netral: "bg-ink/[0.06] text-secondary-foreground ring-1 ring-inset ring-ink/10",
  biru: "bg-[hsl(210_80%_45%/0.1)] text-[hsl(212_70%_30%)] ring-1 ring-inset ring-[hsl(210_80%_45%/0.25)]",
  hijau: "bg-status-hijau/12 text-status-hijau ring-1 ring-inset ring-status-hijau/25",
  kuning: "bg-status-kuning/12 text-[hsl(34_92%_30%)] ring-1 ring-inset ring-status-kuning/25",
  merah: "bg-status-merah/12 text-status-merah ring-1 ring-inset ring-status-merah/25",
} as const;

export function Pill({ tone = "netral", children, className }: { tone?: keyof typeof PILL; children: React.ReactNode; className?: string }) {
  return (
    <span className={cn("inline-flex items-center whitespace-nowrap rounded-md px-2 py-0.5 text-xs font-medium", PILL[tone], className)}>{children}</span>
  );
}

export function PageHeader({ title, description, actions, kembali }: { title: string; description?: string; actions?: React.ReactNode; kembali?: { href: string; label: string } }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0">
        {kembali && (
          <Link href={kembali.href} className="no-print mb-3 inline-flex min-h-9 items-center gap-1.5 rounded-lg pr-2 text-sm font-medium text-muted-foreground transition-colors hover:text-primary">
            <ChevronLeft className="h-4 w-4" aria-hidden />
            {kembali.label}
          </Link>
        )}
        <p className="mb-3 hidden w-fit items-center sm:flex items-center gap-2 rounded-full border border-gold/30 bg-gold/10 px-3 py-1 text-[0.7rem] font-semibold uppercase tracking-[0.2em] text-[hsl(32_90%_30%)]">
          <span className="h-1.5 w-1.5 rounded-full bg-gold" aria-hidden />
          PAS-SIAGA Pangan
        </p>
        <h1 className="text-balance font-display text-[1.5rem] font-bold leading-tight tracking-tight text-ink md:text-[2rem]">{title}</h1>
        {description && <p className="mt-2 max-w-[68ch] text-[0.95rem] leading-relaxed text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}
