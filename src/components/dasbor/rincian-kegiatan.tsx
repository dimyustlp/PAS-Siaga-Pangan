import Link from "next/link";
import { CalendarX2 } from "lucide-react";
import { Kosong } from "@/components/ui/form";
import { TabelCari } from "@/components/ui/tabel-cari";
import type { Overview } from "@/lib/domain/attention";

const BULAN = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

export type InfoKegiatan = { id: string; komoditas: string | null; jam_kegiatan: string | null; jam_kembali: string | null };

type Baris = {
  activityId: string; kode: string; jenis: string; komoditas: string; lokasi: string; jam: string;
  wb: string; sesi: number; jadwal: string; latihan: boolean;
};

function jamPendek(j: string | null) {
  if (!j) return null;
  const [h, m] = j.split(":");
  return `${h.padStart(2, "0")}.${(m ?? "00").padStart(2, "0")}`;
}

/** "25–27 Nov", "30 Nov–2 Des", "27 Nov". */
export function rentangJadwal(tanggal: string[]): string {
  const t = [...tanggal].filter(Boolean).sort();
  if (t.length === 0) return "-";
  const p = (s: string) => { const [, b, h] = s.split("-").map(Number); return { h, b: BULAN[b - 1] }; };
  const a = p(t[0]), z = p(t[t.length - 1]);
  if (t[0] === t[t.length - 1]) return `${a.h} ${a.b}`;
  return a.b === z.b ? `${a.h}–${z.h} ${z.b}` : `${a.h} ${a.b}–${z.h} ${z.b}`;
}

export function susunRincian(rows: Overview[], info: Map<string, InfoKegiatan>): Baris[] {
  const per = new Map<string, Overview[]>();
  for (const r of rows) {
    if (!r.activity_id) continue;
    per.set(r.activity_id, [...(per.get(r.activity_id) ?? []), r]);
  }
  const out: Baris[] = [];
  for (const [id, rs] of per) {
    const r0 = rs[0];
    const i = info.get(id);
    const mulai = jamPendek(i?.jam_kegiatan ?? null), selesai = jamPendek(i?.jam_kembali ?? null);
    const wb = [...new Set(rs.map((r) => r.jumlah_narapidana ?? 0))].sort((a, b) => a - b);
    out.push({
      activityId: id,
      kode: r0.kode_kegiatan ?? "-",
      jenis: r0.jenis_kegiatan ?? "-",
      komoditas: i?.komoditas || "–",
      lokasi: r0.lokasi_nama ?? "-",
      jam: mulai && selesai ? `${mulai}–${selesai}` : mulai ?? "-",
      wb: wb.length <= 1 ? String(wb[0] ?? 0) : `${wb[0]}–${wb[wb.length - 1]}`,
      sesi: rs.length,
      jadwal: rentangJadwal(rs.map((r) => r.tanggal_sesi ?? "")),
      latihan: !!r0.latihan,
    });
  }
  return out.sort((a, b) => a.kode.localeCompare(b.kode));
}

/** Rincian kegiatan per rencana, kolomnya sama dengan tabel Rincian kegiatan pada laporan monitoring. */
export function RincianKegiatan({ baris }: { baris: Baris[] }) {
  if (baris.length === 0) {
    return <Kosong ikon={CalendarX2} judul="Belum ada kegiatan di wilayah kerja Anda">Kegiatan muncul di sini setelah Operator UPT membuat rencana kegiatan dan sesi hariannya.</Kosong>;
  }
  const totalSesi = baris.reduce((a, b) => a + b.sesi, 0);
  return (
    <div className="overflow-x-auto rounded-xl border border-border/70 bg-card shadow-soft">
      <TabelCari className="w-full min-w-[60rem] text-sm">
        <thead className="bg-secondary/70 text-left text-[0.6875rem] font-semibold uppercase tracking-wider text-muted-foreground">
          <tr>
            <th className="px-3 py-2 text-right">No</th>
            <th className="px-3 py-2">Kode kegiatan</th>
            <th className="px-3 py-2">Jenis</th>
            <th className="px-3 py-2">Komoditas</th>
            <th className="px-3 py-2">Lokasi</th>
            <th className="px-3 py-2">Jam</th>
            <th className="px-3 py-2 text-right">WB/sesi</th>
            <th className="px-3 py-2 text-right">Sesi</th>
            <th className="px-3 py-2">Jadwal</th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {baris.map((b, k) => (
            <tr key={b.activityId} className="align-top transition-colors hover:bg-brand-soft/40">
              <td className="px-3 py-2.5 text-right tabular-nums text-muted-foreground">{k + 1}</td>
              <td className="whitespace-nowrap px-3 py-2.5">
                <Link href={`/rencana/${b.activityId}`} className="font-medium text-primary hover:underline">{b.kode}</Link>
                {b.latihan && <span className="ml-1.5 text-[0.7rem] font-semibold text-muted-foreground">LATIHAN</span>}
              </td>
              <td className="px-3 py-2.5">{b.jenis}</td>
              <td className="px-3 py-2.5">{b.komoditas}</td>
              <td className="px-3 py-2.5">{b.lokasi}</td>
              <td className="whitespace-nowrap px-3 py-2.5 tabular-nums">{b.jam}</td>
              <td className="px-3 py-2.5 text-right tabular-nums">{b.wb}</td>
              <td className="px-3 py-2.5 text-right tabular-nums">{b.sesi}</td>
              <td className="whitespace-nowrap px-3 py-2.5">{b.jadwal}</td>
            </tr>
          ))}
        </tbody>
        <tfoot className="border-t bg-secondary/40 text-sm font-semibold">
          <tr>
            <td className="px-3 py-2" />
            <td className="px-3 py-2" colSpan={6}>Jumlah {baris.length} kegiatan</td>
            <td className="px-3 py-2 text-right tabular-nums">{totalSesi}</td>
            <td className="px-3 py-2" />
          </tr>
        </tfoot>
      </TabelCari>
    </div>
  );
}
