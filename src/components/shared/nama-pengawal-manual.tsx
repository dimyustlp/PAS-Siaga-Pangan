"use client";

import * as React from "react";
import { Plus, X } from "lucide-react";

/**
 * Ketik nama pengawal secara manual (untuk petugas yang belum punya akun).
 * Nama yang pernah dipakai di sesi sebelumnya muncul sebagai pilihan isi cepat.
 */
export function NamaPengawalManual({ nilai, onUbah, saran, name }: { nilai: string[]; onUbah: (n: string[]) => void; saran: string[]; name?: string }) {
  const [ketik, setKetik] = React.useState("");
  const ada = (n: string) => nilai.some((x) => x.toLowerCase() === n.toLowerCase());
  const tambah = (n: string) => {
    const bersih = n.trim().replace(/\s+/g, " ").slice(0, 100);
    if (bersih.length < 2 || ada(bersih)) return;
    onUbah([...nilai, bersih]);
  };
  const kirim = () => {
    tambah(ketik);
    setKetik("");
  };
  const belumDipakai = saran.filter((s) => !ada(s));

  return (
    <div className="space-y-2">
      {name && nilai.map((n) => <input key={n} type="hidden" name={name} value={n} />)}
      <div className="flex gap-2">
        <input
          value={ketik}
          onChange={(e) => setKetik(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              kirim();
            }
          }}
          list="saran-nama-pengawal"
          placeholder="Ketik nama pengawal, lalu tekan Enter"
          aria-label="Nama pengawal manual"
          maxLength={100}
          className="h-10 min-w-0 flex-1 rounded-xl border border-input bg-white px-3 text-sm"
        />
        <button type="button" onClick={kirim} disabled={ketik.trim().length < 2} className="inline-flex h-10 items-center gap-1 rounded-xl border border-border bg-white px-3 text-sm font-medium hover:bg-accent disabled:opacity-50">
          <Plus className="h-4 w-4" aria-hidden />Tambah
        </button>
      </div>
      {nilai.length > 0 && (
        <ul className="flex flex-wrap gap-1.5" aria-label="Nama pengawal yang diketik">
          {nilai.map((n) => (
            <li key={n} className="inline-flex items-center gap-1 rounded-full bg-primary/10 py-1 pl-3 pr-1.5 text-sm">
              {n}
              <button type="button" onClick={() => onUbah(nilai.filter((x) => x !== n))} aria-label={`Hapus ${n}`} className="rounded-full p-0.5 text-muted-foreground hover:bg-white hover:text-foreground">
                <X className="h-3.5 w-3.5" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}
      {belumDipakai.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <span className="text-muted-foreground">Pernah dipakai, ketuk untuk isi cepat:</span>
          {belumDipakai.map((s) => (
            <button key={s} type="button" onClick={() => tambah(s)} className="rounded-full border border-border bg-white px-2.5 py-1 hover:bg-accent">
              + {s}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/** Versi mandiri untuk formulir bawaan: nama dikirim lewat input tersembunyi bernama `name`. */
export function NamaPengawalManualBebas({ awal = [], saran, name }: { awal?: string[]; saran: string[]; name: string }) {
  const [nilai, setNilai] = React.useState<string[]>(awal);
  return <NamaPengawalManual nilai={nilai} onUbah={setNilai} saran={saran} name={name} />;
}
