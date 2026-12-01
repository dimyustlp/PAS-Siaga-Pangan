"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, FileUp, Loader2, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { unggah } from "@/components/shared/upload-field";
import { attachSessionDocument } from "@/lib/actions/sessions";
import { fmtTanggalPendek } from "@/lib/format";
import { cn } from "@/lib/utils";

export type SesiDokumen = { id: string; tanggal_sesi: string; sp: boolean; rp: boolean };
type Jenis = "surat_perintah" | "rencana_pengamanan";
type Hasil = { id: string; jenis: Jenis; ok: boolean; pesan: string };

const JUDUL: Record<Jenis, string> = { surat_perintah: "Surat perintah", rencana_pengamanan: "Rencana pengamanan" };

/**
 * Melengkapi surat perintah dan rencana pengamanan untuk banyak sesi sekaligus.
 * Satu berkas (mis. satu surat perintah yang berlaku untuk seluruh periode kegiatan) disalin ke setiap sesi terpilih.
 * Sesi yang sudah lewat tahap persiapan dicatat sebagai unggahan susulan.
 */
export function LengkapiDokumen({ sesi, activityId }: { sesi: SesiDokumen[]; activityId: string }) {
  const router = useRouter();
  const kurang = sesi.filter((s) => !s.sp || !s.rp);
  const [pilih, setPilih] = React.useState<string[]>(kurang.map((s) => s.id));
  const [berkas, setBerkas] = React.useState<Record<Jenis, File | null>>({ surat_perintah: null, rencana_pengamanan: null });
  const [jalan, setJalan] = React.useState(false);
  const [kemajuan, setKemajuan] = React.useState({ selesai: 0, total: 0 });
  const [hasil, setHasil] = React.useState<Hasil[]>([]);

  if (sesi.length === 0) return null;

  const alih = (id: string) => setPilih((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  // Hanya dokumen yang memang belum ada pada sesi itu yang dikirim; yang sudah ada tidak ditimpa.
  const tugas = sesi
    .filter((s) => pilih.includes(s.id))
    .flatMap((s) =>
      (["surat_perintah", "rencana_pengamanan"] as Jenis[])
        .filter((j) => berkas[j] && !(j === "surat_perintah" ? s.sp : s.rp))
        .map((j) => ({ s, j })),
    );

  async function mulai() {
    setJalan(true);
    setHasil([]);
    setKemajuan({ selesai: 0, total: tugas.length });
    const catat: Hasil[] = [];
    for (const { s, j } of tugas) {
      const f = berkas[j]!;
      const up = await unggah("pas-siaga-documents", s.id, f);
      if ("error" in up) {
        catat.push({ id: s.id, jenis: j, ok: false, pesan: up.error });
      } else {
        const r = await attachSessionDocument({ session_id: s.id, jenis: j, path: up.path });
        catat.push({ id: s.id, jenis: j, ok: r.ok, pesan: r.ok ? (r.data.susulan ? "tersimpan (susulan)" : "tersimpan") : r.error });
      }
      setKemajuan((k) => ({ ...k, selesai: k.selesai + 1 }));
      setHasil([...catat]);
    }
    setJalan(false);
    router.refresh();
  }

  const gagal = hasil.filter((h) => !h.ok).length;
  const tanggal = new Map(sesi.map((s) => [s.id, s.tanggal_sesi]));

  return (
    <section id="lengkapi-dokumen" className="kaca space-y-4 rounded-2xl p-5" aria-labelledby="h-lengkapi">
      <div>
        <h2 id="h-lengkapi" className="font-display text-lg font-semibold">Lengkapi surat perintah dan rencana pengamanan</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {kurang.length === 0
            ? "Semua sesi pada kegiatan ini sudah memiliki kedua dokumen."
            : `${kurang.length} dari ${sesi.length} sesi belum lengkap. Pilih pindaian dokumen asli yang sudah ditandatangani; satu berkas dapat dipakai untuk beberapa sesi sekaligus. Dokumen yang sudah ada tidak akan ditimpa.`}
        </p>
      </div>

      {kurang.length > 0 && (
        <div className="rounded-xl border border-border bg-secondary/40 p-3 text-sm">
          <p className="font-medium">Belum punya dokumennya?</p>
          <p className="mt-0.5 text-xs text-muted-foreground">Buat konsep berkop UPT yang terisi dari data kegiatan ini, sunting seperlunya, cetak, tandatangani, pindai, lalu unggah di bawah.</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <Button asChild size="sm" variant="outline"><a href={`/rencana/${activityId}/konsep?jenis=sp`} target="_blank" rel="noreferrer">Konsep surat perintah</a></Button>
            <Button asChild size="sm" variant="outline"><a href={`/rencana/${activityId}/konsep?jenis=rp`} target="_blank" rel="noreferrer">Konsep rencana pengamanan</a></Button>
          </div>
        </div>
      )}

      {kurang.length > 0 && (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            {(["surat_perintah", "rencana_pengamanan"] as Jenis[]).map((j) => (
              <div key={j} className="isian space-y-1.5">
                <label htmlFor={`lk-${j}`} className="text-sm font-medium">{JUDUL[j]}</label>
                <Input id={`lk-${j}`} type="file" accept=".pdf,.jpg,.jpeg,.png,.docx" disabled={jalan} onChange={(e) => setBerkas((b) => ({ ...b, [j]: e.target.files?.[0] ?? null }))} />
                <p className="text-xs text-muted-foreground">PDF, JPG, PNG, atau DOCX, maksimal 20 MB.</p>
              </div>
            ))}
          </div>

          <fieldset className="space-y-2">
            <legend className="text-sm font-medium">Pakai untuk sesi</legend>
            <div className="flex gap-2">
              <Button type="button" size="sm" variant="outline" disabled={jalan} onClick={() => setPilih(kurang.map((s) => s.id))}>Pilih semua yang belum lengkap</Button>
              <Button type="button" size="sm" variant="outline" disabled={jalan} onClick={() => setPilih([])}>Kosongkan</Button>
            </div>
            <ul className="grid gap-1 sm:grid-cols-2 lg:grid-cols-3">
              {kurang.map((s) => (
                <li key={s.id}>
                  <label className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-secondary">
                    <input type="checkbox" className="h-4 w-4" checked={pilih.includes(s.id)} disabled={jalan} onChange={() => alih(s.id)} />
                    <span className="font-medium">{fmtTanggalPendek(s.tanggal_sesi)}</span>
                    <span className="text-xs text-muted-foreground">
                      {[!s.sp && "SP belum", !s.rp && "RP belum"].filter(Boolean).join(" · ")}
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          </fieldset>

          <div className="flex flex-wrap items-center gap-3">
            <Button type="button" onClick={mulai} memuat={jalan} disabled={tugas.length === 0}>
              {!jalan && <FileUp className="h-4 w-4" aria-hidden />}
              {jalan ? `Mengunggah ${kemajuan.selesai}/${kemajuan.total}…` : `Simpan ke ${new Set(tugas.map((t) => t.s.id)).size} sesi`}
            </Button>
            {tugas.length === 0 && !jalan && <span className="text-xs text-muted-foreground">Pilih berkas dan minimal satu sesi.</span>}
          </div>
          {jalan && (
            <div role="progressbar" aria-label="Kemajuan unggah" aria-valuemin={0} aria-valuemax={kemajuan.total} aria-valuenow={kemajuan.selesai} className="h-1.5 overflow-hidden rounded-full bg-secondary">
              <div className="h-full bg-brand transition-[width]" style={{ width: `${kemajuan.total ? (kemajuan.selesai / kemajuan.total) * 100 : 0}%` }} />
            </div>
          )}
        </>
      )}

      {hasil.length > 0 && !jalan && (
        <Alert tone={gagal ? "waspada" : "sukses"}>
          {gagal ? `${hasil.length - gagal} dokumen tersimpan, ${gagal} gagal. Lihat rincian di bawah.` : `${hasil.length} dokumen tersimpan.`}
        </Alert>
      )}
      {hasil.length > 0 && (
        <ul className="space-y-1 text-xs" aria-live="polite">
          {hasil.map((h, i) => (
            <li key={i} className={cn("flex items-start gap-1.5", h.ok ? "text-[hsl(152_70%_24%)]" : "text-[hsl(0_70%_40%)]")}>
              {h.ok ? <CheckCircle2 className="mt-px h-3.5 w-3.5 shrink-0" aria-hidden /> : <XCircle className="mt-px h-3.5 w-3.5 shrink-0" aria-hidden />}
              {fmtTanggalPendek(tanggal.get(h.id) ?? "")} · {JUDUL[h.jenis]}: {h.pesan}
            </li>
          ))}
          {jalan && <li className="flex items-center gap-1.5 text-muted-foreground"><Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />Memproses…</li>}
        </ul>
      )}
    </section>
  );
}
