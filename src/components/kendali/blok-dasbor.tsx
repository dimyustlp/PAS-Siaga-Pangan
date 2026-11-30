import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Pill } from "@/components/ui/form";
import { StatusBadge, type SecurityStatus } from "@/components/ui/status-badge";
import type { SesiLengkap } from "@/lib/data/session-full";
import { VARIABEL_STATUS } from "@/lib/domain/instrumen-status";
import { fmtWaktu } from "@/lib/format";
import { longgar } from "@/lib/supabase/longgar";
import { createClient } from "@/lib/supabase/server";

type Baris = Record<string, unknown>;
const ada = (v: unknown) => !(v === null || v === undefined || v === "");
const s = (v: unknown, kosong = "belum dicatat") => (ada(v) ? String(v) : kosong);
const n = (v: unknown) => new Intl.NumberFormat("id-ID", { maximumFractionDigits: 2 }).format(Number(v ?? 0));

function Item({ k, children }: { k: string; children: React.ReactNode }) {
  return (
    <li className="grid grid-cols-[minmax(0,9.5rem)_1fr] gap-2">
      <span className="text-muted-foreground">{k}</span>
      <span className="text-foreground">{children}</span>
    </li>
  );
}

/** Delapan hal pokok yang dipantau pada satu sesi harian, mengikuti pedoman. */
export async function BlokDasborSesi({ data }: { data: SesiLengkap }) {
  const { sesi, kegiatan, lokasi, ringkas, rekonsiliasi } = data;
  const db = longgar(await createClient());
  const [kel, ptg, vars, alat, akses, kual, sebagian] = await Promise.all([
    db.from("sesi_kelompok").select("nama,jumlah_wb,area_aktif,pengawas").eq("session_id", sesi.id),
    db.from("petugas_sesi").select("nama").eq("session_id", sesi.id),
    db.from("status_variabel").select("no,status").eq("session_id", sesi.id),
    db.from("kontrol_alat").select("jenis,selisih,tindakan").eq("session_id", sesi.id),
    db.from("akses_pihak_luar").select("id,waktu_masuk,waktu_keluar,barang_hasil,jumlah,satuan,serah_terima").eq("session_id", sesi.id),
    db.from("v_kualitas_data").select("*").eq("session_id", sesi.id).maybeSingle(),
    db.from("pengembalian_sebagian").select("jumlah_wb").eq("session_id", sesi.id),
  ]);
  const kelompok = (kel.data ?? []) as Baris[];
  const petugas = (ptg.data ?? []) as Baris[];
  const peta = new Map(((vars.data ?? []) as Baris[]).map((v) => [Number(v.no), v.status as SecurityStatus | null]));
  const alatRows = (alat.data ?? []) as Baris[];
  const aksesRows = (akses.data ?? []) as Baris[];
  const kq = (kual.data ?? null) as Baris | null;
  const selisihAlat = alatRows.filter((a) => Number(a.selisih ?? 0) !== 0);
  const selisihBelumTindak = selisihAlat.filter((a) => !a.tindakan).length;
  const apdRows = alatRows.filter((a) => a.jenis === "APD");
  const bahanRows = alatRows.filter((a) => a.jenis === "Bahan");
  const tlTerbuka = data.tindakLanjut.filter((t) => !t.selesai_at).length;
  const sebagianTotal = ((sebagian.data ?? []) as Baris[]).reduce((a, b) => a + Number(b.jumlah_wb ?? 0), 0);
  const kejadian = data.gangguan.length;
  const kejadianTerbuka = data.gangguan.filter((g) => !g.status_penyelesaian).length;
  const berlaku = VARIABEL_STATUS.filter((v) => !(v.no === 7 && !sesi.pakai_gelang_monitor));
  const belumDiperiksa = berlaku.filter((v) => !peta.has(v.no)).length;
  const namaPengawal = sesi.petugas_ids.map((id) => data.nama.get(id) ?? "Pengawal").join(", ");
  const posisi = lokasi?.posisi === "Luar UPT" ? "di luar area pengamanan utama" : lokasi?.posisi === "Dalam UPT" ? "di dalam area UPT" : null;
  const pengawas = kelompok.map((k) => (ada(k.pengawas) ? String(k.pengawas) : null)).filter(Boolean).join(", ");

  const blok: { judul: string; isi: React.ReactNode }[] = [
    {
      judul: "Ringkasan untuk pimpinan",
      isi: (
        <>
          <Item k="Kegiatan">{ringkas.upt_nama ?? ringkas.kode_upt} · {kegiatan.kode_kegiatan}</Item>
          <Item k="Status keamanan"><StatusBadge status={sesi.status_keamanan as SecurityStatus} /></Item>
          <Item k="Jumlah WB">Keluar {s(ringkas.wbp_keluar, "-")} · hitungan terakhir {s(ringkas.wbp_terakhir_dihitung, "-")} · sudah kembali {s(ringkas.wbp_kembali, "-")}</Item>
          <Item k="Pengawal">{sesi.petugas_ids.length === 0 ? "belum ditugaskan" : namaPengawal}</Item>
          <Item k="Data terakhir masuk">{ringkas.diperbarui_at ? fmtWaktu(ringkas.diperbarui_at) : "belum ada"}</Item>
        </>
      ),
    },
    {
      judul: "Lokasi dan lahan",
      isi: (
        <>
          <Item k="Lokasi">{lokasi?.nama ?? "-"}{posisi ? ` (${posisi})` : ""}</Item>
          <Item k="Luas lahan">Tersedia {kegiatan.luas_lahan_ha === null ? "belum diisi" : `${n(kegiatan.luas_lahan_ha)} ha`} · dikerjakan hari ini {sesi.lahan_aktif_ha === null ? "belum diisi" : `${n(sesi.lahan_aktif_ha)} ha`}</Item>
          <Item k="Komoditas">{s(kegiatan.komoditas, "belum diisi")}</Item>
          <Item k="Pekerjaan">{s(kegiatan.tahap_pekerjaan, "belum diisi")}</Item>
          <Item k="Mitra">{s(kegiatan.mitra, "tidak ada")}</Item>
          <Item k="Batas area">{s(kegiatan.batas_area, "belum diisi")}</Item>
          <Item k="Kelompok kerja">{kelompok.length === 0 ? "belum dibagi" : kelompok.map((k) => `${k.nama} (${k.jumlah_wb} WB)`).join(", ")}</Item>
        </>
      ),
    },
    {
      judul: "WB peserta dan petugas",
      isi: (
        <>
          <Item k="WB yang ikut">{data.nominatif ? `${data.nominatif.length} orang tercantum di daftar` : "-"} (rencana {sesi.jumlah_narapidana} orang)</Item>
          <Item k="Petugas hadir">{petugas.length === 0 ? "belum dicatat oleh pengawal" : petugas.map((p) => p.nama).join(", ")}</Item>
          <Item k="Pengawas kelompok">{pengawas || "belum diisi"}</Item>
          <Item k="Hitungan terakhir">{ada(ringkas.wbp_terakhir_dihitung) ? `${ringkas.wbp_terakhir_dihitung} WB` : "belum ada hitungan di lokasi"}</Item>
        </>
      ),
    },
    {
      judul: "Pemeriksaan pengamanan dan tindak lanjut",
      isi: (
        <>
          <li className="space-y-1">
            {berlaku.map((v) => {
              const st = peta.get(v.no);
              return (
                <div key={v.no} className="flex items-start justify-between gap-2">
                  <span className="text-muted-foreground">{v.no}. {v.judul}</span>
                  <Pill tone={st === "HIJAU" ? "hijau" : st === "KUNING" ? "kuning" : st ? "merah" : "netral"}>{peta.has(v.no) ? (st ?? "tidak berlaku") : "belum diperiksa"}</Pill>
                </div>
              );
            })}
          </li>
          <Item k="Belum diperiksa">{belumDiperiksa === 0 ? "semua sudah diperiksa" : `${belumDiperiksa} dari ${berlaku.length} hal`}</Item>
          <Item k="Tindak lanjut">{data.tindakLanjut.length === 0 ? "tidak ada" : `${tlTerbuka} belum selesai dari ${data.tindakLanjut.length}`}</Item>
        </>
      ),
    },
    {
      judul: "Gelang dan kejadian",
      isi: (
        <>
          <Item k="Gelang pemantau">{sesi.pakai_gelang_monitor ? "dipakai pada sesi ini" : "tidak dipakai pada sesi ini"}</Item>
          <Item k="Gangguan/kejadian">{kejadian === 0 ? "tidak ada yang dicatat" : `${kejadian} dicatat, ${kejadianTerbuka} belum dicek Kepala Pengamanan`}</Item>
        </>
      ),
    },
    {
      judul: "Pengembalian WB dan ketepatan data",
      isi: (
        <>
          <Item k="Cocokkan WB">Keluar {s(rekonsiliasi?.wbpKeluar, "-")} · kembali {s(rekonsiliasi?.wbpKembali, "-")}{sebagianTotal > 0 ? ` (termasuk ${sebagianTotal} yang dikembalikan lebih awal)` : ""}</Item>
          <Item k="Cocokkan alat">Keluar {s(rekonsiliasi?.alatKeluar, "-")} · kembali {s(rekonsiliasi?.alatKembali, "-")}</Item>
          <Item k="Bisa ditutup?">{rekonsiliasi?.siapTutup ? "Ya, semua syarat terpenuhi" : `Belum${rekonsiliasi?.alasan.length ? `: ${rekonsiliasi.alasan.join("; ")}` : ""}`}</Item>
          <Item k="Cek lapangan terakhir">{kq?.cek_terakhir_at ? fmtWaktu(String(kq.cek_terakhir_at)) : "belum ada"}</Item>
          <Item k="Data terakhir masuk">{kq?.diterima_terakhir_at ? fmtWaktu(String(kq.diterima_terakhir_at)) : "belum ada"}</Item>
          <Item k="Catatan bermasalah">{n(kq?.entri_susulan)} diisi belakangan · {n(kq?.entri_terlambat)} terlambat dikirim · {n(kq?.entri_belum_verifikasi)} belum dicek pimpinan</Item>
        </>
      ),
    },
    {
      judul: "Keselamatan kerja dan bahan",
      isi: (
        <>
          <Item k="Alat pelindung diri">{apdRows.length === 0 ? "belum dicatat" : `${apdRows.length} catatan`}</Item>
          <Item k="Bahan yang diawasi">{bahanRows.length === 0 ? "belum dicatat" : `${bahanRows.length} catatan`}</Item>
          <Item k="Alat/bahan kurang">{selisihAlat.length === 0 ? "tidak ada selisih" : `${selisihAlat.length} selisih, ${selisihBelumTindak} belum ditindaklanjuti`}</Item>
          <li className="text-xs text-muted-foreground">Kecelakaan kerja dicatat sebagai gangguan.</li>
        </>
      ),
    },
    {
      judul: "Orang luar dan hasil produksi",
      isi: (
        <>
          <Item k="Orang/kendaraan luar">{aksesRows.length === 0 ? "tidak ada yang masuk" : `${aksesRows.length} tercatat masuk`}</Item>
          <Item k="Hasil yang dibawa">{aksesRows.filter((a) => a.barang_hasil).length === 0 ? "tidak ada" : `${aksesRows.filter((a) => a.serah_terima).length} dari ${aksesRows.filter((a) => a.barang_hasil).length} sudah ada serah terimanya`}</Item>
        </>
      ),
    },
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle>Ringkasan kondisi sesi</CardTitle>
        <CardDescription>Delapan hal pokok yang dipantau sesuai pedoman. Catatan yang terlambat dikirim atau belum dicek pimpinan belum dianggap sebagai keadaan terbaru.</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-3 md:grid-cols-2">
        {blok.map((b, i) => (
          <div key={b.judul} className="rounded-xl border border-border/70 bg-white/70 p-4 text-sm">
            <p className="mb-2 font-semibold">{i + 1}. {b.judul}</p>
            <ul className="space-y-1">{b.isi}</ul>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
