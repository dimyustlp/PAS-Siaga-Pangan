"use client";

import * as React from "react";
import { Plus, X } from "lucide-react";

export type PengawalNip = { nama: string; nip: string };

const bersihNip = (v: string) => v.replace(/\D/g, "").slice(0, 18);
const rapiNama = (v: string) => v.trim().replace(/\s+/g, " ").slice(0, 100);

/**
 * Daftar pengawal yang bertugas: setiap orang wajib nama lengkap dan NIP 18 angka.
 * Pasangan nama dan NIP yang pernah dipakai muncul sebagai pilihan isi cepat.
 */
export function NamaPengawalManual({ nilai, onUbah, saran, name }: { nilai: PengawalNip[]; onUbah: (n: PengawalNip[]) => void; saran: PengawalNip[]; name?: string }) {
  const [nama, setNama] = React.useState("");
  const [nip, setNip] = React.useState("");
  const [galat, setGalat] = React.useState<string | null>(null);
  const adaNip = (n: string) => nilai.some((x) => x.nip === n);

  const tambah = (p: PengawalNip): boolean => {
    const n = rapiNama(p.nama);
    const k = bersihNip(p.nip);
    if (n.length < 3) return setGalat("Tulis nama lengkap pengawal (minimal 3 huruf)."), false;
    if (k.length !== 18) return setGalat("NIP wajib 18 angka."), false;
    if (adaNip(k)) return setGalat("NIP ini sudah ada di daftar."), false;
    if (nilai.length >= 20) return setGalat("Maksimal 20 pengawal."), false;
    setGalat(null);
    onUbah([...nilai, { nama: n, nip: k }]);
    return true;
  };
  const kirim = () => {
    if (tambah({ nama, nip })) {
      setNama("");
      setNip("");
    }
  };
  const enter = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
      kirim();
    }
  };
  const belumDipakai = saran.filter((s) => !adaNip(s.nip));

  return (
    <div className="space-y-2">
      {name && nilai.map((p, i) => (
        <React.Fragment key={`${i}-${p.nip}`}>
          <input type="hidden" name={`${name}_nama`} value={p.nama} />
          <input type="hidden" name={`${name}_nip`} value={p.nip} />
        </React.Fragment>
      ))}
      <div className="grid gap-2 sm:grid-cols-[1fr_12rem_auto]">
        <input
          value={nama}
          onChange={(e) => setNama(e.target.value)}
          onKeyDown={enter}
          placeholder="Nama lengkap pengawal"
          aria-label="Nama lengkap pengawal"
          maxLength={100}
          autoComplete="off"
          className="h-10 min-w-0 rounded-xl border border-input bg-white px-3 text-sm"
        />
        <input
          value={nip}
          onChange={(e) => setNip(bersihNip(e.target.value))}
          onKeyDown={enter}
          placeholder="NIP 18 angka"
          aria-label="NIP pengawal"
          inputMode="numeric"
          autoComplete="off"
          className="h-10 min-w-0 rounded-xl border border-input bg-white px-3 font-mono text-sm"
        />
        <button type="button" onClick={kirim} disabled={rapiNama(nama).length < 3 || nip.length !== 18} className="inline-flex h-10 items-center justify-center gap-1 rounded-xl border border-border bg-white px-3 text-sm font-medium hover:bg-accent disabled:opacity-50">
          <Plus className="h-4 w-4" aria-hidden />Tambah
        </button>
      </div>
      <p className="text-xs text-muted-foreground">{nip.length > 0 && nip.length < 18 ? `NIP baru ${nip.length} dari 18 angka.` : "Setiap pengawal wajib ditulis nama lengkap dan NIP-nya."}</p>
      {galat && <p role="alert" className="text-xs text-status-merah">{galat}</p>}
      {nilai.length > 0 ? (
        <ul className="space-y-1.5" aria-label="Pengawal yang bertugas">
          {nilai.map((p, i) => (
            <li key={`${i}-${p.nip}`} className="flex items-center justify-between gap-2 rounded-xl bg-primary/10 px-3 py-1.5 text-sm">
              <span className="min-w-0">
                <span className="font-medium">{i + 1}. {p.nama}</span>
                {p.nip.length === 18 ? <span className="ml-2 font-mono text-xs text-muted-foreground">NIP {p.nip}</span> : <span className="ml-2 text-xs font-medium text-status-merah">NIP belum diisi, hapus lalu tambah ulang</span>}
              </span>
              <button type="button" onClick={() => onUbah(nilai.filter((_, j) => j !== i))} aria-label={`Hapus ${p.nama}`} className="rounded-full p-1 text-muted-foreground hover:bg-white hover:text-foreground">
                <X className="h-3.5 w-3.5" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="rounded-xl border border-dashed px-3 py-2 text-xs text-status-merah">Belum ada pengawal. Tambahkan minimal satu nama lengkap dan NIP.</p>
      )}
      {belumDipakai.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <span className="text-muted-foreground">Pernah bertugas, ketuk untuk isi cepat:</span>
          {belumDipakai.map((s) => (
            <button key={s.nip} type="button" onClick={() => tambah(s)} className="rounded-full border border-border bg-white px-2.5 py-1 hover:bg-accent" title={`NIP ${s.nip}`}>
              + {s.nama}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/** Versi mandiri untuk formulir bawaan: nilai dikirim lewat input tersembunyi `${name}_nama` dan `${name}_nip`. */
export function NamaPengawalManualBebas({ awal = [], saran, name }: { awal?: PengawalNip[]; saran: PengawalNip[]; name: string }) {
  const [nilai, setNilai] = React.useState<PengawalNip[]>(awal);
  return <NamaPengawalManual nilai={nilai} onUbah={setNilai} saran={saran} name={name} />;
}

/** Gabungkan kolom petugas_nama dan petugas_nip dari database menjadi pasangan. */
export function pasanganPengawal(nama: string[] | null | undefined, nip: string[] | null | undefined): PengawalNip[] {
  return (nama ?? []).map((n, i) => ({ nama: n, nip: (nip ?? [])[i] ?? "" }));
}
