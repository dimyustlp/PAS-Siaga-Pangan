"use client";

import * as React from "react";
import { AlertTriangle, HelpCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

type Opsi = { judul?: string; ya?: string; tidak?: string; bahaya?: boolean };
type Permintaan = Opsi & { pesan: string; jawab: (v: boolean) => void };

const ACARA = "pas:konfirmasi";

/**
 * Pengganti window.confirm: kotak tanya bergaya aplikasi, bisa dipakai dengan papan ketik dan pembaca layar.
 * Bila KonfirmasiHost belum terpasang (mis. halaman galat), jatuh ke window.confirm bawaan.
 */
export function konfirmasi(pesan: string, opsi: Opsi = {}): Promise<boolean> {
  if (typeof window === "undefined") return Promise.resolve(false);
  if (!(window as unknown as { __konfirmasiSiap?: boolean }).__konfirmasiSiap) return Promise.resolve(window.confirm(pesan));
  return new Promise((jawab) => window.dispatchEvent(new CustomEvent<Permintaan>(ACARA, { detail: { pesan, jawab, ...opsi } })));
}

/** Pasang sekali di layout akar. */
export function KonfirmasiHost() {
  const kotak = React.useRef<HTMLDialogElement>(null);
  const tombolYa = React.useRef<HTMLButtonElement>(null);
  const [minta, setMinta] = React.useState<Permintaan | null>(null);

  React.useEffect(() => {
    const w = window as unknown as { __konfirmasiSiap?: boolean };
    w.__konfirmasiSiap = true;
    const dengar = (e: Event) => setMinta((e as CustomEvent<Permintaan>).detail);
    window.addEventListener(ACARA, dengar);
    return () => {
      w.__konfirmasiSiap = false;
      window.removeEventListener(ACARA, dengar);
    };
  }, []);

  React.useEffect(() => {
    const d = kotak.current;
    if (!d || !minta) return;
    if (!d.open) d.showModal();
    // Tindakan berbahaya: fokus awal di "Batal" agar Enter tidak langsung menghapus.
    if (!minta.bahaya) tombolYa.current?.focus();
  }, [minta]);

  function selesai(v: boolean) {
    minta?.jawab(v);
    kotak.current?.close();
    setMinta(null);
  }

  const bahaya = minta?.bahaya ?? /hapus|batalkan|cabut|tolak|tidak bisa dibatalkan|tidak dapat dibatalkan|nonaktif/i.test(minta?.pesan ?? "");
  const Ikon = bahaya ? AlertTriangle : HelpCircle;

  return (
    <dialog
      ref={kotak}
      onCancel={(e) => {
        e.preventDefault();
        selesai(false);
      }}
      onClick={(e) => e.target === kotak.current && selesai(false)}
      aria-labelledby="konfirmasi-judul"
      aria-describedby="konfirmasi-pesan"
      className="kotak-tanya m-auto w-[min(28rem,calc(100vw-2rem))] rounded-2xl border border-border bg-white p-0 text-foreground shadow-[0_30px_80px_-20px_rgba(9,16,30,0.45)]"
    >
      {minta && (
        <div className="p-5">
          <div className="flex items-start gap-3">
            <span className={bahaya ? "flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-destructive/12 text-[hsl(0_70%_42%)]" : "flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary"}>
              <Ikon className="h-5 w-5" aria-hidden />
            </span>
            <div className="min-w-0 pt-0.5">
              <h2 id="konfirmasi-judul" className="font-display text-base font-semibold">{minta.judul ?? (bahaya ? "Yakin lanjutkan?" : "Konfirmasi")}</h2>
              <p id="konfirmasi-pesan" className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">{minta.pesan}</p>
            </div>
          </div>
          <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button type="button" variant="outline" onClick={() => selesai(false)}>{minta.tidak ?? "Batal"}</Button>
            <Button ref={tombolYa} type="button" variant={bahaya ? "bahaya" : "default"} onClick={() => selesai(true)}>{minta.ya ?? (bahaya ? "Ya, lanjutkan" : "Ya")}</Button>
          </div>
        </div>
      )}
    </dialog>
  );
}
