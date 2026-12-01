"use client";

import * as React from "react";
import { UserCog } from "lucide-react";
import { ActionForm } from "@/components/shared/action-form";
import { Button } from "@/components/ui/button";
import { NamaPengawalManual, type PengawalNip } from "@/components/shared/nama-pengawal-manual";
import { ubahPenugasan } from "@/lib/actions/sessions";

export type PengawalPilihan = { id: string; full_name: string };

/** Operator menugaskan atau mengganti pengawal: wajib nama lengkap dan NIP; akun Pengawal pengisi lapangan opsional. */
export function PenugasanSesi({ sessionId, awal, awalPengawal = [], pengawal, saranNama = [] }: { sessionId: string; awal: string[]; awalPengawal?: PengawalNip[]; pengawal: PengawalPilihan[]; saranNama?: PengawalNip[] }) {
  const [buka, setBuka] = React.useState(false);
  const [dipilih, setDipilih] = React.useState<string[]>(awal);
  const [daftar, setDaftar] = React.useState<PengawalNip[]>(awalPengawal);
  const akun = awal.map((id) => pengawal.find((p) => p.id === id)?.full_name ?? "Pengawal");
  const alih = (id: string) => setDipilih((d) => (d.includes(id) ? d.filter((x) => x !== id) : [...d, id]));
  const kurangNip = awalPengawal.length === 0 || awalPengawal.some((p) => p.nip.length !== 18);

  return (
    <div className="space-y-2">
      {awalPengawal.length > 0 ? (
        <ul className="space-y-0.5 text-sm">
          {awalPengawal.map((p, i) => (
            <li key={`${i}-${p.nip}`}>
              {p.nama} {p.nip.length === 18 ? <span className="font-mono text-xs text-muted-foreground">NIP {p.nip}</span> : <span className="text-xs text-status-merah">NIP belum diisi</span>}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-status-merah">Belum ada nama dan NIP pengawal.</p>
      )}
      {akun.length > 0 && <p className="text-xs text-muted-foreground">Akun pengisi lapangan: {akun.join(", ")}</p>}
      <Button type="button" size="sm" variant={kurangNip ? "default" : "outline"} onClick={() => setBuka((b) => !b)} aria-expanded={buka}>
        <UserCog className="h-4 w-4" aria-hidden />{buka ? "Tutup" : kurangNip ? "Lengkapi nama dan NIP pengawal" : "Ubah pengawal"}
      </Button>
      {buka && (
        <ActionForm
          action={ubahPenugasan}
          submit="Simpan penugasan"
          success="Penugasan tersimpan."
          resetOnSuccess={false}
          build={() => ({ session_id: sessionId, petugas_ids: dipilih, petugas_nama: daftar.map((p) => p.nama), petugas_nip: daftar.map((p) => p.nip) })}
          className="space-y-3 rounded-lg border bg-secondary/30 p-3"
        >
          <div>
            <p className="mb-1.5 text-sm font-medium">Pengawal yang bertugas (wajib nama lengkap dan NIP)</p>
            <NamaPengawalManual nilai={daftar} onUbah={setDaftar} saran={saranNama} />
          </div>
          {pengawal.length > 0 && (
            <details className="rounded-xl border border-border bg-white/60 p-3" open={dipilih.length > 0}>
              <summary className="cursor-pointer text-sm font-medium">Akun Pengawal untuk mengisi di lapangan (opsional) · {dipilih.length} dipilih</summary>
              <div className="mt-2 grid gap-1 sm:grid-cols-2">
                {pengawal.map((p) => (
                  <label key={p.id} className="flex cursor-pointer items-center gap-2 rounded px-2 py-1 text-sm hover:bg-secondary">
                    <input type="checkbox" checked={dipilih.includes(p.id)} onChange={() => alih(p.id)} className="h-4 w-4" />
                    {p.full_name}
                  </label>
                ))}
              </div>
            </details>
          )}
        </ActionForm>
      )}
    </div>
  );
}
