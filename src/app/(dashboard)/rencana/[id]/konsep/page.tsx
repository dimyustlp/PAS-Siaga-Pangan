import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { KopCetak } from "@/components/laporan/kop-cetak";
import { PrintButton } from "@/components/shared/print-button";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/auth";
import { ambilKopUpt } from "@/lib/data/kop-upt";
import { labelJenis } from "@/lib/domain/jenis-kegiatan";
import { fmtTanggal, hariIniWib } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Konsep dokumen" };
export const dynamic = "force-dynamic";

type Jenis = "sp" | "rp";
const kosong = "....................................";

/**
 * Konsep surat perintah (sp) atau rencana pengamanan (rp) yang diisi otomatis dari data rencana kegiatan.
 * Isinya dapat disunting langsung di layar sebelum dicetak. Tanggal surat memakai tanggal hari ini;
 * dokumen dicetak, ditandatangani pejabat berwenang, dipindai, lalu diunggah lewat "Lengkapi dokumen".
 */
export default async function KonsepDokumenPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ jenis?: string }> }) {
  const { id } = await params;
  const jenis: Jenis = (await searchParams).jenis === "rp" ? "rp" : "sp";
  if (!z.string().uuid().safeParse(id).success) notFound();
  await requireUser();
  const supabase = await createClient();
  const [{ data: r }, { data: a }, { data: sesi }] = await Promise.all([
    supabase.from("v_rencana_kegiatan").select("*").eq("activity_id", id).maybeSingle(),
    supabase.from("activities").select("batas_area,rute,titik_komunikasi,akses_warga,komoditas,tahap_pekerjaan,mitra,pendamping_teknis,jam_kegiatan,jam_kembali").eq("id", id).maybeSingle(),
    supabase
      .from("daily_sessions")
      .select("id,tanggal_sesi,jumlah_narapidana,jumlah_alat_kerja,rincian_alat,interval_pemeriksaan,pakai_gelang_monitor,petugas_nama,petugas_nip,bimker_penanggung_jawab,petugas_blok,petugas_p2u")
      .eq("activity_id", id)
      .order("tanggal_sesi"),
  ]);
  if (!r) notFound();
  const kop = await ambilKopUpt(r.kode_upt ?? "");
  const daftar = sesi ?? [];

  // Pengawal dari seluruh sesi (nama lengkap + NIP), tanpa duplikat.
  const pengawal = new Map<string, { nama: string; nip: string }>();
  daftar.forEach((s) => (s.petugas_nama ?? []).forEach((n, i) => {
    const nip = (s.petugas_nip ?? [])[i] ?? "";
    pengawal.set(nip || n.toLowerCase(), { nama: n, nip });
  }));
  const barisPengawal = [...pengawal.values()];

  const tglPertama = daftar[0]?.tanggal_sesi ?? r.tanggal_mulai;
  const tglTerakhir = daftar[daftar.length - 1]?.tanggal_sesi ?? r.rencana_berakhir ?? r.tanggal_mulai;
  const periode = tglPertama === tglTerakhir ? fmtTanggal(tglPertama) : `${fmtTanggal(tglPertama)} s.d. ${fmtTanggal(tglTerakhir)}`;
  const jam = a?.jam_kegiatan ? `pukul ${a.jam_kegiatan}${a.jam_kembali ? ` s.d. ${a.jam_kembali}` : ""} WIB` : `pukul ${kosong} WIB`;
  const kegiatan = `${labelJenis(r.jenis_kegiatan, r.detail_kegiatan)}${a?.komoditas ? ` (${a.komoditas})` : ""}`;
  const lokasi = r.lokasi_nama ?? kosong;
  const maksWb = daftar.reduce((m, s) => Math.max(m, s.jumlah_narapidana ?? 0), 0);
  const interval = daftar[0]?.interval_pemeriksaan ?? 60;
  const tanggalSurat = fmtTanggal(hariIniWib());
  const kota = kop.kota ?? kosong;
  const tabel = "border border-black px-1.5 py-0.5 align-top";
  const judul = jenis === "sp" ? "SURAT PERINTAH" : "RENCANA PENGAMANAN KEGIATAN";

  return (
    <div className="space-y-4">
      <div className="no-print mx-auto max-w-[21cm] space-y-3">
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline" size="sm"><Link href={`/rencana/${id}#lengkapi-dokumen`}>Kembali</Link></Button>
          <Button asChild variant={jenis === "sp" ? "default" : "outline"} size="sm"><Link href={`?jenis=sp`}>Surat perintah</Link></Button>
          <Button asChild variant={jenis === "rp" ? "default" : "outline"} size="sm"><Link href={`?jenis=rp`}>Rencana pengamanan</Link></Button>
          <PrintButton />
        </div>
        <div className="rounded-xl border border-status-kuning/40 bg-status-kuning/10 px-3.5 py-2.5 text-sm text-[hsl(32_90%_26%)]">
          Ini <b>konsep</b> yang diisi dari data rencana kegiatan. Klik teks mana saja untuk menyunting (nomor surat, dasar hukum, pangkat dan jabatan, nama pejabat). Tanggal surat memakai tanggal hari ini. Setelah dicetak dan ditandatangani pejabat berwenang, pindai lalu unggah lewat &ldquo;Lengkapi dokumen&rdquo;; sistem mencatatnya sebagai unggahan susulan.
        </div>
      </div>

      <article
        contentEditable
        suppressContentEditableWarning
        spellCheck={false}
        className="mx-auto max-w-[21cm] bg-white px-[1.8cm] py-[1.4cm] font-serif text-[11.5pt] leading-normal text-black shadow-soft outline-none print:max-w-none print:p-0 print:shadow-none"
      >
        <KopCetak kop={kop} />
        <p className="text-center font-bold underline">{judul}</p>
        <p className="mb-5 text-center">Nomor: {jenis === "sp" ? r.nomor_surat_perintah ?? kosong : kosong}</p>

        {jenis === "sp" ? (
          <>
            <table className="mb-3 w-full"><tbody>
              <tr className="align-top"><td className="w-28">Menimbang</td><td className="w-4">:</td><td>bahwa dalam rangka pengamanan kegiatan ketahanan pangan berupa {kegiatan} di {lokasi} yang melibatkan Warga Binaan Pemasyarakatan, perlu menugaskan petugas untuk melaksanakan pengawalan dan pengamanan kegiatan tersebut.</td></tr>
              <tr className="align-top"><td className="pt-2">Dasar</td><td className="pt-2">:</td><td className="pt-2">
                <ol className="ml-4 list-decimal space-y-0.5">
                  <li>Undang-Undang Nomor 22 Tahun 2022 tentang Pemasyarakatan;</li>
                  <li>{kosong} (peraturan pengamanan yang berlaku);</li>
                  <li>Rencana kegiatan ketahanan pangan {r.kode_kegiatan}{r.nomor_persetujuan ? ` dan persetujuan Nomor ${r.nomor_persetujuan}` : ""}.</li>
                </ol>
              </td></tr>
            </tbody></table>

            <p className="my-3 text-center font-bold tracking-[0.3em]">MEMERINTAHKAN</p>
            <p className="mb-1">Kepada:</p>
            <table className="mb-3 w-full border-collapse text-[10.5pt]">
              <thead><tr><th className={`${tabel} w-8`}>No</th><th className={tabel}>Nama</th><th className={tabel}>NIP</th><th className={tabel}>Pangkat/Gol.</th><th className={tabel}>Jabatan</th></tr></thead>
              <tbody>
                {(barisPengawal.length ? barisPengawal : [{ nama: kosong, nip: kosong }]).map((p, i) => (
                  <tr key={i}><td className={`${tabel} text-center`}>{i + 1}</td><td className={tabel}>{p.nama}</td><td className={tabel}>{p.nip || kosong}</td><td className={tabel}>&nbsp;</td><td className={tabel}>Petugas Pengawal</td></tr>
                ))}
              </tbody>
            </table>

            <table className="mb-6 w-full"><tbody>
              <tr className="align-top"><td className="w-28">Untuk</td><td className="w-4">:</td><td>
                <ol className="ml-4 list-decimal space-y-1">
                  <li>Melaksanakan pengawalan dan pengamanan Warga Binaan Pemasyarakatan paling banyak {maksWb || kosong} orang pada kegiatan {kegiatan} di {lokasi}, pada {periode} {jam};</li>
                  <li>Melakukan pemeriksaan keluar dan masuk melalui P2U, serta penghitungan jumlah Warga Binaan Pemasyarakatan dan alat kerja setiap {interval} menit selama kegiatan berlangsung;</li>
                  <li>Segera melaporkan setiap gangguan keamanan dan ketertiban kepada Kepala Pengamanan;</li>
                  <li>Mencatat pelaksanaan setiap tahap pengawalan pada aplikasi PAS-SIAGA Pangan;</li>
                  <li>Melaksanakan perintah ini dengan penuh tanggung jawab.</li>
                </ol>
              </td></tr>
            </tbody></table>
          </>
        ) : (
          <>
            <p className="mb-1 font-bold">A. Identitas Kegiatan</p>
            <table className="mb-3 w-full"><tbody>
              {([
                ["Kode kegiatan", r.kode_kegiatan],
                ["Jenis kegiatan", kegiatan],
                ["Lokasi", `${lokasi}${r.luas_lahan_ha ? ` (${r.luas_lahan_ha} ha)` : ""}`],
                ["Periode", periode],
                ["Waktu", jam],
                ["Tahap pekerjaan", a?.tahap_pekerjaan ?? "-"],
                ["Mitra / pendamping teknis", [a?.mitra, a?.pendamping_teknis].filter(Boolean).join(" / ") || "-"],
              ] as const).map(([k, v]) => (
                <tr key={k} className="align-top"><td className="w-52">{k}</td><td className="w-4">:</td><td>{v}</td></tr>
              ))}
            </tbody></table>

            <p className="mb-1 font-bold">B. Jadwal, Peserta, dan Alat Kerja</p>
            <table className="mb-3 w-full border-collapse text-[10pt]">
              <thead><tr><th className={`${tabel} w-8`}>No</th><th className={tabel}>Tanggal</th><th className={tabel}>Jumlah WBP</th><th className={tabel}>Alat kerja</th><th className={tabel}>Pengawal (NIP)</th><th className={tabel}>Petugas blok / P2U / Bimker</th></tr></thead>
              <tbody>
                {daftar.map((s, i) => (
                  <tr key={s.id}>
                    <td className={`${tabel} text-center`}>{i + 1}</td>
                    <td className={tabel}>{fmtTanggal(s.tanggal_sesi)}</td>
                    <td className={`${tabel} text-center`}>{s.jumlah_narapidana}</td>
                    <td className={tabel}>{s.jumlah_alat_kerja}{s.rincian_alat ? ` (${s.rincian_alat})` : ""}</td>
                    <td className={tabel}>{(s.petugas_nama ?? []).map((n, j) => `${n}${(s.petugas_nip ?? [])[j] ? ` (${(s.petugas_nip ?? [])[j]})` : ""}`).join("; ") || "-"}</td>
                    <td className={tabel}>{[s.petugas_blok, s.petugas_p2u, s.bimker_penanggung_jawab].map((x) => x || "-").join(" / ")}</td>
                  </tr>
                ))}
                {daftar.length === 0 && <tr><td colSpan={6} className={tabel}>Belum ada sesi.</td></tr>}
              </tbody>
            </table>

            <p className="mb-1 font-bold">C. Batas Area, Rute, dan Komunikasi</p>
            <table className="mb-3 w-full"><tbody>
              {([
                ["Batas area kegiatan", a?.batas_area],
                ["Rute berangkat dan pulang", a?.rute],
                ["Titik komunikasi", a?.titik_komunikasi],
                ["Akses warga sekitar", a?.akses_warga],
              ] as const).map(([k, v]) => (
                <tr key={k} className="align-top"><td className="w-52">{k}</td><td className="w-4">:</td><td>{v || kosong}</td></tr>
              ))}
            </tbody></table>

            <p className="mb-1 font-bold">D. Langkah Pengamanan</p>
            <ol className="mb-3 ml-5 list-decimal space-y-0.5">
              <li>Sebelum berangkat: pemeriksaan badan, penghitungan WBP, dan pencatatan alat kerja di P2U.</li>
              <li>Menuju lokasi: WBP dikawal melalui rute yang ditetapkan, tanpa singgah di luar rute.</li>
              <li>Selama kegiatan: penghitungan WBP dan alat kerja setiap {interval} menit; WBP tidak keluar dari batas area kegiatan{daftar.some((s) => s.pakai_gelang_monitor) ? "; gelang monitor dipasang dan dipantau" : ""}.</li>
              <li>Kembali ke UPT: penghitungan akhir WBP dan alat kerja, pemeriksaan badan, serta serah terima di P2U.</li>
            </ol>

            <p className="mb-1 font-bold">E. Penanganan Gangguan</p>
            <ol className="mb-6 ml-5 list-decimal space-y-0.5">
              <li>Selisih jumlah WBP atau alat kerja: hentikan kegiatan, kumpulkan WBP, lakukan penghitungan ulang, dan laporkan kepada Kepala Pengamanan.</li>
              <li>Gangguan keamanan atau cuaca buruk: hentikan kegiatan dan kembalikan WBP ke UPT melalui rute yang ditetapkan.</li>
              <li>Setiap kejadian dicatat pada aplikasi PAS-SIAGA Pangan dan ditindaklanjuti sesuai arahan pimpinan.</li>
            </ol>
          </>
        )}

        <div className={jenis === "rp" ? "flex items-start justify-between gap-6" : "flex justify-end"} style={{ breakInside: "avoid" }}>
          {jenis === "rp" && (
            <div className="w-[7.5cm]">
              <p>&nbsp;</p>
              <p>Disusun oleh,</p>
              <p>Kepala Pengamanan,</p>
              <div className="h-[2.4cm]" />
              <p className="font-bold underline">{kosong}</p>
              <p>NIP {kosong}</p>
            </div>
          )}
          <div className="w-[8cm]">
            {jenis === "sp" ? <><p>Dikeluarkan di : {kota}</p><p>Pada tanggal : {tanggalSurat}</p></> : <><p>{kota}, {tanggalSurat}</p><p>Mengetahui,</p></>}
            <p className={jenis === "sp" ? "mt-2" : ""}>Kepala {kop.upt},</p>
            <div className="h-[2.4cm]" />
            <p className="font-bold underline">{kosong}</p>
            <p>NIP {kosong}</p>
          </div>
        </div>
      </article>
    </div>
  );
}
