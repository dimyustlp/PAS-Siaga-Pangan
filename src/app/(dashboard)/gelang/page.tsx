import Link from "next/link";
import { BatteryLow, BellRing, CheckCircle2 } from "lucide-react";
import { ActionButton, ActionForm } from "@/components/shared/action-form";
import { RealtimeRefresh } from "@/components/shared/realtime-refresh";
import { TautanGelang } from "@/components/shared/tautan-gelang";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, Field, PageHeader, Pill, Select, Textarea, Kosong } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { aturZonaUnit, hapusUnitGelang, konfirmasiAlarm, simpanUnitGelang } from "@/lib/actions/gelang";
import { requireUser } from "@/lib/auth";
import { fmtWaktu, sejak } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { TabelCari } from "@/components/ui/tabel-cari";

export const metadata = { title: "Gelang" };
export const dynamic = "force-dynamic";

export default async function GelangPage() {
  const supabase = await createClient();
  const [user, menunggu, riwayat, unit, upt, statusUnit] = await Promise.all([
    requireUser(),
    supabase.from("v_gelang_alarm").select("*").eq("status", "Menunggu").order("waktu", { ascending: false }).limit(200),
    supabase.from("v_gelang_alarm").select("*").neq("status", "Menunggu").order("waktu", { ascending: false }).limit(50),
    supabase.from("gelang_unit").select("*").order("kode_unit").limit(1000),
    supabase.from("master_upt").select("kode,nama").order("nama"),
    supabase.from("v_gelang_unit_status").select("*").eq("aktif", true).order("alarm_menunggu", { ascending: false }).order("kode_unit").limit(500),
  ]);
  const daftarStatus = statusUnit.data ?? [];
  const angkaBaterai = (v: string | null) => {
    const m = v?.match(/\d+/);
    return m ? Number(m[0]) : null;
  };
  const baterai = (u: (typeof daftarStatus)[number]) => angkaBaterai(u.baterai_nilai);
  const bateraiRendah = daftarStatus.filter((u) => {
    const b = baterai(u);
    return b !== null && b <= (u.ambang_baterai ?? 20);
  }).length;
  const daftarMenunggu = menunggu.data ?? [];
  const daftarRiwayat = riwayat.data ?? [];
  const daftarUnit = unit.data ?? [];
  const daftarUpt = upt.data ?? [];
  const bisaAtur = user.role === "administrator" || user.role === "operator";
  const bisaLihatSesi = user.role !== "pengawal";
  const namaUpt = (kode: string) => daftarUpt.find((u) => u.kode === kode)?.nama ?? kode;

  const idWb = [...new Set(daftarUnit.map((u) => u.inmate_id).filter((x): x is string => !!x))];
  const wb = idWb.length ? (await supabase.from("master_inmates").select("id,nama,nomor_registrasi").in("id", idWb)).data ?? [] : [];

  return (
    <div className="mx-auto max-w-[1680px] space-y-6">
      <PageHeader
        title="Gelang"
        description="Alarm dari sistem pemantauan gelang. Setiap alarm dikonfirmasi langsung dengan petugas di lokasi sebelum ditutup."
        actions={<><RealtimeRefresh tabel={["gelang_alarm"]} /><TautanGelang /></>}
      />
      {(menunggu.error || riwayat.error) && <Alert tone="bahaya">Alarm belum bisa dibaca. Muat ulang halaman.</Alert>}

      <section aria-label="Alarm menunggu konfirmasi" className="space-y-3">
        <h2 className="flex items-center gap-2 text-lg font-bold tracking-tight"><BellRing className="h-5 w-5 text-status-merah" aria-hidden />Menunggu konfirmasi <span className="text-muted-foreground">({daftarMenunggu.length})</span></h2>
        {daftarMenunggu.length === 0 && <Kosong ikon={CheckCircle2} judul="Tidak ada alarm yang menunggu">Alarm gelang monitor yang masuk akan tampil di sini untuk dikonfirmasi.</Kosong>}
        {daftarMenunggu.map((a) => (
          <Card key={a.id} className="border-status-merah/40">
            <CardContent className="space-y-3 p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-semibold">{a.jenis}</p>
                  <p className="text-sm text-muted-foreground">
                    {a.wb_nama ?? a.unit_nama}{a.nomor_registrasi ? ` · ${a.nomor_registrasi}` : ""} · {a.upt_nama ?? "UPT belum terpetakan"}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {fmtWaktu(a.waktu)} ({sejak(a.waktu)}){a.lokasi ? ` · ${a.lokasi}` : ""}{a.baterai ? ` · baterai ${a.baterai}` : ""}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {!a.session_id && <Pill tone="kuning">Tanpa sesi aktif</Pill>}
                  {a.session_id && bisaLihatSesi && <Link href={`/sesi/${a.session_id}`} className="text-sm font-semibold text-brand hover:underline">{a.kode_kegiatan ?? "Lihat sesi"}</Link>}
                </div>
              </div>
              <ActionForm action={konfirmasiAlarm} submit="Simpan konfirmasi" fields={{ id: { v: a.id }, status: { s: "status" }, tindakan: { s: "tindakan" } }} className="grid gap-3 sm:grid-cols-[12rem_1fr_auto] sm:items-end">
                <Field label="Hasil" htmlFor={`s-${a.id}`}>
                  <Select id={`s-${a.id}`} name="status" defaultValue="Dikonfirmasi"><option>Dikonfirmasi</option><option>Bukan gangguan</option></Select>
                </Field>
                <Field label="Hasil konfirmasi dengan petugas" htmlFor={`t-${a.id}`}>
                  <Input id={`t-${a.id}`} name="tindakan" required minLength={3} maxLength={1000} placeholder="Mis. Petugas Pos 2 sudah dihubungi, WB di tempat" />
                </Field>
              </ActionForm>
            </CardContent>
          </Card>
        ))}
      </section>

      <Card>
        <CardHeader>
          <CardTitle>Kondisi unit</CardTitle>
          <CardDescription>
            Zona pemantauan, baterai, dan sinyal terakhir dari setiap gelang aktif.{bateraiRendah > 0 ? ` ${bateraiRendah} unit baterainya sudah di bawah ambang.` : ""}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5 overflow-x-auto">
          {daftarStatus.length === 0 ? (
            <p className="text-sm text-muted-foreground">Belum ada unit gelang aktif. Daftarkan unit pada bagian Pemetaan unit gelang.</p>
          ) : (
            <TabelCari className="w-full min-w-[48rem] text-sm">
              <thead className="text-left text-[0.6875rem] font-semibold uppercase tracking-wider text-muted-foreground"><tr><th className="py-2 pr-3">Unit / WB</th><th className="py-2 pr-3">Zona</th><th className="py-2 pr-3">Baterai</th><th className="py-2 pr-3">Sinyal</th><th className="py-2">Alarm</th></tr></thead>
              <tbody className="divide-y">
                {daftarStatus.map((u) => {
                  const b = baterai(u);
                  const rendah = b !== null && b <= (u.ambang_baterai ?? 20);
                  return (
                    <tr key={u.id} className="align-top">
                      <td className="py-2.5 pr-3"><span className="font-medium">{u.wb_nama ?? u.nama_unit ?? u.kode_unit}</span><span className="block text-xs text-muted-foreground">{u.kode_unit} · {u.upt_nama ?? u.kode_upt}</span></td>
                      <td className="py-2.5 pr-3">{u.zona_nama ? <>{u.zona_nama}{u.zona_radius_m ? <span className="text-xs text-muted-foreground"> · radius {u.zona_radius_m} m</span> : null}{u.zona_status ? <span className="block text-xs text-muted-foreground">{u.zona_status}{u.zona_terakhir_at ? ` · ${sejak(u.zona_terakhir_at)}` : ""}</span> : null}</> : <span className="text-muted-foreground">Belum ditetapkan</span>}</td>
                      <td className="py-2.5 pr-3">{u.baterai_nilai ? <span className="inline-flex items-center gap-1.5">{rendah ? <BatteryLow className="h-4 w-4 text-status-merah" aria-hidden /> : null}<Pill tone={rendah ? "merah" : "hijau"}>{u.baterai_nilai}</Pill></span> : <span className="text-muted-foreground">-</span>}{u.baterai_terakhir_at ? <span className="block text-xs text-muted-foreground">{sejak(u.baterai_terakhir_at)} · ambang {u.ambang_baterai}%</span> : null}</td>
                      <td className="py-2.5 pr-3">{u.sinyal_status ? <>{u.sinyal_status}{u.sinyal_terakhir_at ? <span className="block text-xs text-muted-foreground">{sejak(u.sinyal_terakhir_at)}</span> : null}</> : <span className="text-muted-foreground">-</span>}</td>
                      <td className="py-2.5">{(u.alarm_menunggu ?? 0) > 0 ? <Pill tone="merah">{u.alarm_menunggu} menunggu</Pill> : <Pill tone="netral">Tidak ada</Pill>}</td>
                    </tr>
                  );
                })}
              </tbody>
            </TabelCari>
          )}
          {bisaAtur && daftarUnit.length > 0 && (
            <ActionForm action={aturZonaUnit} submit="Simpan zona" fields={{ id: { s: "z-unit" }, zona_nama: { s: "z-nama" }, zona_radius_m: { n: "z-rad" }, ambang_baterai: { n: "z-amb" } }} className="grid gap-3 rounded-xl border border-border/70 p-4 sm:grid-cols-2 lg:grid-cols-[1.4fr_1.4fr_0.8fr_0.8fr_auto] lg:items-end">
              <Field label="Unit" htmlFor="z-unit"><Select id="z-unit" name="z-unit" required defaultValue=""><option value="" disabled>Pilih unit</option>{daftarUnit.map((u) => <option key={u.id} value={u.id}>{u.kode_unit}{u.nama_unit ? ` · ${u.nama_unit}` : ""}</option>)}</Select></Field>
              <Field label="Nama zona" htmlFor="z-nama"><Input id="z-nama" name="z-nama" maxLength={150} placeholder="Mis. Lahan sawah blok B" /></Field>
              <Field label="Radius (m)" htmlFor="z-rad"><Input id="z-rad" name="z-rad" type="number" min={10} max={100000} /></Field>
              <Field label="Ambang baterai (%)" htmlFor="z-amb"><Input id="z-amb" name="z-amb" type="number" min={1} max={90} required defaultValue={20} /></Field>
            </ActionForm>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Riwayat terakhir</CardTitle><CardDescription>50 alarm terakhir yang sudah dikonfirmasi.</CardDescription></CardHeader>
        <CardContent className="overflow-x-auto">
          {daftarRiwayat.length === 0 ? (
            <p className="text-sm text-muted-foreground">Belum ada riwayat.</p>
          ) : (
            <TabelCari className="w-full min-w-[40rem] text-sm">
              <thead className="text-left text-[0.6875rem] font-semibold uppercase tracking-wider text-muted-foreground"><tr><th className="py-2 pr-3">Waktu</th><th className="py-2 pr-3">Alarm</th><th className="py-2 pr-3">Unit / WB</th><th className="py-2 pr-3">Hasil</th><th className="py-2">Keterangan</th></tr></thead>
              <tbody className="divide-y">
                {daftarRiwayat.map((a) => (
                  <tr key={a.id}>
                    <td className="py-2 pr-3 whitespace-nowrap text-xs">{fmtWaktu(a.waktu)}</td>
                    <td className="py-2 pr-3">{a.jenis}</td>
                    <td className="py-2 pr-3">{a.wb_nama ?? a.unit_nama}</td>
                    <td className="py-2 pr-3"><Pill tone={a.status === "Dikonfirmasi" ? "merah" : "netral"}>{a.status}</Pill></td>
                    <td className="py-2 text-xs text-muted-foreground">{a.tindakan}{a.dikonfirmasi_nama ? ` (${a.dikonfirmasi_nama})` : ""}</td>
                  </tr>
                ))}
              </tbody>
            </TabelCari>
          )}
        </CardContent>
      </Card>

      {bisaAtur && (
        <Card>
          <CardHeader>
            <CardTitle>Pemetaan unit gelang</CardTitle>
            <CardDescription>
              Nama unit di sistem gelang diawali kode, mis. &quot;0834_M Hendi F&quot; berarti kode 0834. Alarm hanya bisa masuk ke UPT bila kodenya terdaftar di sini.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <ActionForm
              action={simpanUnitGelang}
              submit="Simpan unit"
              fields={{ kode_upt: { s: "kode_upt" }, teks: { s: "teks" } }}
              success="Unit tersimpan."
              className="space-y-3"
            >
              <Field label="UPT" htmlFor="g-upt">
                <Select id="g-upt" name="kode_upt" required defaultValue={user.role === "administrator" ? "" : (user.kodeUpt ?? "")}>
                  {user.role === "administrator" && <option value="">Pilih UPT</option>}
                  {(user.role === "administrator" ? daftarUpt : daftarUpt.filter((u) => u.kode === user.kodeUpt)).map((u) => <option key={u.kode} value={u.kode}>{u.nama}</option>)}
                </Select>
              </Field>
              <Field label="Daftar unit" htmlFor="g-teks" hint="Satu baris per unit: kode, nama (opsional), nomor registrasi WB (opsional). Pisahkan dengan koma. Contoh: 0834, M Hendi F, AII-123/2024">
                <Textarea id="g-teks" name="teks" required rows={5} placeholder={"0834, M Hendi F, AII-123/2024\n0835, Budi S"} />
              </Field>
            </ActionForm>

            <div className="overflow-x-auto">
              {daftarUnit.length === 0 ? (
                <p className="text-sm text-muted-foreground">Belum ada unit terdaftar.</p>
              ) : (
                <TabelCari className="w-full min-w-[34rem] text-sm">
                  <thead className="text-left text-[0.6875rem] font-semibold uppercase tracking-wider text-muted-foreground"><tr><th className="py-2 pr-3">Kode</th><th className="py-2 pr-3">Nama unit</th><th className="py-2 pr-3">WB</th><th className="py-2 pr-3">UPT</th><th className="py-2" /></tr></thead>
                  <tbody className="divide-y">
                    {daftarUnit.map((u) => {
                      const w = wb.find((x) => x.id === u.inmate_id);
                      return (
                        <tr key={u.id}>
                          <td className="py-2 pr-3 font-mono text-xs">{u.kode_unit}</td>
                          <td className="py-2 pr-3">{u.nama_unit ?? "-"}</td>
                          <td className="py-2 pr-3">{w ? `${w.nama} (${w.nomor_registrasi})` : "-"}</td>
                          <td className="py-2 pr-3">{namaUpt(u.kode_upt)}</td>
                          <td className="py-2 text-right"><ActionButton action={hapusUnitGelang} input={{ id: u.id }} label="Hapus" variant="destructive" confirm="Hapus unit ini dari pemetaan?" /></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </TabelCari>
              )}
            </div>
          </CardContent>
        </Card>
      )}
      <p className="flex items-center gap-1.5 text-xs text-muted-foreground"><CheckCircle2 className="h-3.5 w-3.5" aria-hidden />Sistem ini hanya menerima alarm. Posisi WB tidak dipantau terus-menerus di sini.</p>
    </div>
  );
}
