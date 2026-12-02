import { ActionForm } from "@/components/shared/action-form";
import { Field, Select, Textarea } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { createActivity, createSession, updateSession } from "@/lib/actions/sessions";
import { createLocation, importInmates } from "@/lib/actions/master";
import { NamaPengawalManualBebas } from "@/components/shared/nama-pengawal-manual";
import { pasanganPengawal, type PengawalNip } from "@/lib/domain/pengawal";
import { PilihTitik } from "@/components/peta/pilih-titik";
import type { Tables } from "@/lib/supabase/database.types";

type Pengawal = { id: string; full_name: string; nip: string | null };

function DaftarPengawal({ pengawal, pilih = [] }: { pengawal: Pengawal[]; pilih?: string[] }) {
  if (pengawal.length === 0) {
    return <p className="text-sm text-status-merah">Belum ada akun Pengawal aktif di UPT Anda. Minta Administrator membuatkannya.</p>;
  }
  return (
    <div className="grid gap-1 sm:grid-cols-2">
      {pengawal.map((p) => (
        <label key={p.id} className="flex cursor-pointer items-center gap-2 rounded px-2 py-1 text-sm hover:bg-secondary">
          <input type="checkbox" name="petugas" value={p.id} defaultChecked={pilih.includes(p.id)} className="h-4 w-4" />
          {p.full_name}
        </label>
      ))}
    </div>
  );
}

export function FormKegiatan({ lokasi }: { lokasi: Tables<"master_locations">[] }) {
  return (
    <ActionForm
      action={createActivity}
      submit="Simpan rencana kegiatan"
      success="Rencana kegiatan tersimpan. Kode kegiatan dibuat otomatis."
      fields={{
        jenis_kegiatan: { s: "jenis" },
        lokasi_id: { s: "lokasi" },
        tanggal_mulai: { s: "mulai" },
        rencana_berakhir: { s: "berakhir" },
        luas_lahan_ha: { n: "luas" },
        batas_area: { s: "batas" },
        rute: { s: "rute" },
        titik_komunikasi: { s: "komunikasi" },
        akses_warga: { s: "akses" },
        nomor_persetujuan: { s: "persetujuan" },
        nomor_surat_perintah: { s: "sp" },
        komoditas: { s: "komoditas" },
        tahap_pekerjaan: { s: "tahap" },
        mitra: { s: "mitra" },
        pendamping_teknis: { s: "pendamping" },
        jam_kegiatan: { s: "jam_mulai" },
        jam_kembali: { s: "jam_kembali" },
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Jenis kegiatan" htmlFor="jenis">
          <Select id="jenis" name="jenis" required defaultValue="">
            <option value="" disabled>Pilih jenis</option>
            <option>Pertanian</option><option>Peternakan</option><option>Perikanan</option><option>Perkebunan</option><option>Lainnya</option>
          </Select>
        </Field>
        <Field label="Lokasi" htmlFor="lokasi">
          <Select id="lokasi" name="lokasi" required defaultValue="">
            <option value="" disabled>{lokasi.length ? "Pilih lokasi" : "Tambahkan lokasi dulu di bawah"}</option>
            {lokasi.map((l) => <option key={l.id} value={l.id}>{l.nama} · {l.posisi}</option>)}
          </Select>
        </Field>
        <Field label="Tanggal mulai" htmlFor="mulai"><Input id="mulai" name="mulai" type="date" required /></Field>
        <Field label="Rencana berakhir" htmlFor="berakhir"><Input id="berakhir" name="berakhir" type="date" /></Field>
        <Field label="Luas lahan atau kolam (hektare)" htmlFor="luas"><Input id="luas" name="luas" inputMode="decimal" placeholder="mis. 2,5" /></Field>
        <Field label="Nomor persetujuan kegiatan" htmlFor="persetujuan"><Input id="persetujuan" name="persetujuan" /></Field>
        <Field label="Nomor surat perintah" htmlFor="sp"><Input id="sp" name="sp" /></Field>
        <Field label="Komoditas" htmlFor="komoditas"><Input id="komoditas" name="komoditas" placeholder="Contoh: sayuran, lele, ayam petelur" /></Field>
        <Field label="Tahap pekerjaan" htmlFor="tahap"><Input id="tahap" name="tahap" placeholder="Contoh: pengolahan lahan, panen" /></Field>
        <Field label="Jam kegiatan" htmlFor="jam_mulai"><Input id="jam_mulai" name="jam_mulai" type="time" /></Field>
        <Field label="Jam kembali ke blok" htmlFor="jam_kembali"><Input id="jam_kembali" name="jam_kembali" type="time" /></Field>
        <Field label="Mitra (bila ada)" htmlFor="mitra"><Input id="mitra" name="mitra" /></Field>
        <Field label="Pendamping teknis (bila ada)" htmlFor="pendamping" hint="Pendamping atau mitra tidak memberikan izin pergerakan WB."><Input id="pendamping" name="pendamping" /></Field>
        <Field label="Titik komunikasi" htmlFor="komunikasi" hint="Mis. pos jaga, nomor radio atau telepon."><Input id="komunikasi" name="komunikasi" /></Field>
        <Field label="Batas area kegiatan" htmlFor="batas" className="sm:col-span-2"><Textarea id="batas" name="batas" rows={2} placeholder="Batas-batas area yang boleh dijangkau WB" /></Field>
        <Field label="Rute berangkat dan pulang" htmlFor="rute" className="sm:col-span-2"><Textarea id="rute" name="rute" rows={2} /></Field>
        <Field label="Akses warga sekitar" htmlFor="akses" className="sm:col-span-2" hint="Siapa saja yang bisa berinteraksi di area kegiatan dan bagaimana diatur."><Textarea id="akses" name="akses" rows={2} /></Field>
      </div>
    </ActionForm>
  );
}

const kolomSesi = {
  tanggal_sesi: { s: "tanggal" },
  petugas_ids: { a: "petugas" },
  petugas_nama: { a: "petugas_nama" },
  petugas_nip: { a: "petugas_nip" },
  jumlah_alat_kerja: { n: "alat" },
  rincian_alat: { s: "rincian" },
  interval_pemeriksaan: { n: "interval" },
  pakai_gelang_monitor: { b: "gelang" },
  bimker_penanggung_jawab: { s: "bimker" },
  petugas_blok: { s: "blok" },
  petugas_p2u: { s: "p2u" },
} as const;

function IsianSesi({ pengawal, awal, saranNama = [] }: { pengawal: Pengawal[]; awal?: Tables<"daily_sessions">; saranNama?: PengawalNip[] }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="Tanggal sesi" htmlFor="tanggal"><Input id="tanggal" name="tanggal" type="date" required defaultValue={awal?.tanggal_sesi} /></Field>
      <Field label="Hitung WB setiap (menit)" htmlFor="interval" hint="Jarak waktu antar penghitungan WB di lokasi, 5 sampai 480 menit.">
        <Input id="interval" name="interval" type="number" min={5} max={480} required defaultValue={awal?.interval_pemeriksaan ?? 60} />
      </Field>
      <Field label="Jumlah alat kerja" htmlFor="alat"><Input id="alat" name="alat" type="number" min={0} required defaultValue={awal?.jumlah_alat_kerja ?? 0} /></Field>
      <Field label="Rincian alat kerja" htmlFor="rincian"><Input id="rincian" name="rincian" defaultValue={awal?.rincian_alat ?? ""} placeholder="Mis. 10 cangkul, 5 sabit" /></Field>
      <Field label="Pembimbing kerja (Bimker) penanggung jawab" htmlFor="bimker"><Input id="bimker" name="bimker" defaultValue={awal?.bimker_penanggung_jawab ?? ""} /></Field>
      <Field label="Petugas blok" htmlFor="blok"><Input id="blok" name="blok" defaultValue={awal?.petugas_blok ?? ""} /></Field>
      <Field label="Petugas P2U" htmlFor="p2u"><Input id="p2u" name="p2u" defaultValue={awal?.petugas_p2u ?? ""} /></Field>
      <label className="flex items-center gap-2 self-end pb-2 text-sm">
        <input type="checkbox" name="gelang" className="h-4 w-4" defaultChecked={awal?.pakai_gelang_monitor ?? false} />
        Sesi memakai gelang monitor
      </label>
      <Field label="Pengawal yang bertugas" className="sm:col-span-2" hint="Wajib: tulis nama lengkap dan NIP setiap pengawal. Nama dan NIP ini tercetak di laporan resmi dan pesan Telegram.">
        <div className="space-y-3">
          <NamaPengawalManualBebas awal={pasanganPengawal(awal?.petugas_nama, awal?.petugas_nip)} saran={saranNama} name="petugas" />
          {pengawal.length > 0 && (
            <details className="rounded-xl border border-border bg-secondary/40 p-3" open={(awal?.petugas_ids ?? []).length > 0}>
              <summary className="cursor-pointer text-sm font-medium">Akun Pengawal untuk mengisi di lapangan (opsional)</summary>
              <p className="mb-2 mt-1 text-xs text-muted-foreground">Akun yang dipilih dapat membuka sesi ini di HP untuk mengisi empat tahap. Identitas pengawal tetap diambil dari nama dan NIP di atas.</p>
              <DaftarPengawal pengawal={pengawal} pilih={awal?.petugas_ids} />
            </details>
          )}
        </div>
      </Field>
    </div>
  );
}

export function FormSesiBaru({ kegiatan, pengawal, saranNama = [] }: { kegiatan: { id: string; label: string }[]; pengawal: Pengawal[]; saranNama?: PengawalNip[] }) {
  return (
    <ActionForm
      action={createSession}
      submit="Buat sesi harian"
      success="Sesi dibuat dengan status Menunggu. Lengkapi daftar WB yang ikut, dokumen wajib, dan pemeriksaan kesiapan di halaman sesi."
      fields={{ activity_id: { s: "kegiatan" }, jumlah_narapidana: { v: 0 }, ...kolomSesi }}
    >
      <Field label="Kegiatan" htmlFor="kegiatan">
        <Select id="kegiatan" name="kegiatan" required defaultValue="">
          <option value="" disabled>{kegiatan.length ? "Pilih kegiatan" : "Buat rencana kegiatan dulu"}</option>
          {kegiatan.map((k) => <option key={k.id} value={k.id}>{k.label}</option>)}
        </Select>
      </Field>
      <IsianSesi pengawal={pengawal} saranNama={saranNama} />
    </ActionForm>
  );
}

export function FormSesiUbah({ sesi, pengawal, saranNama = [] }: { sesi: Tables<"daily_sessions">; pengawal: Pengawal[]; saranNama?: PengawalNip[] }) {
  return (
    <ActionForm
      action={updateSession}
      submit="Simpan perubahan sesi"
      resetOnSuccess={false}
      fields={{ session_id: { v: sesi.id }, jumlah_narapidana: { v: sesi.jumlah_narapidana }, ...kolomSesi }}
    >
      <IsianSesi pengawal={pengawal} awal={sesi} saranNama={saranNama} />
    </ActionForm>
  );
}

export function FormLokasi({ kodeUpt, pusat }: { kodeUpt?: string; pusat?: { lat: number; lng: number } | null }) {
  return (
    <ActionForm
      action={createLocation}
      submit="Simpan lokasi"
      fields={{
        ...(kodeUpt ? { kode_upt: { v: kodeUpt } } : {}),
        nama: { s: "nama" }, kode: { s: "kode" }, keterangan: { s: "ket" }, luas_ha: { n: "luas" }, posisi: { s: "posisi" }, titik: { s: "titik" },
        jenis_lahan: { s: "jenis" }, status_lahan: { s: "status" }, komoditas_utama: { s: "komoditas" },
        jarak_km: { n: "jarak" }, daya_tampung_wbp: { n: "daya" }, pj_lokasi: { s: "pj" },
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Nama lokasi" htmlFor="l-nama"><Input id="l-nama" name="nama" required /></Field>
        <Field label="Letak lokasi" htmlFor="l-posisi" hint="Menentukan bentuk penanda di peta: lingkaran untuk di dalam UPT, belah ketupat untuk di luar UPT.">
          <Select id="l-posisi" name="posisi" defaultValue="Dalam UPT"><option>Dalam UPT</option><option>Luar UPT</option></Select>
        </Field>
        <Field label="Kode (opsional)" htmlFor="l-kode"><Input id="l-kode" name="kode" /></Field>
        <Field label="Jenis lahan" htmlFor="l-jenis" hint="Mis. sawah, kebun, kolam, kandang."><Input id="l-jenis" name="jenis" maxLength={60} /></Field>
        <Field label="Status lahan" htmlFor="l-status">
          <Select id="l-status" name="status" defaultValue=""><option value="">Belum diisi</option><option>Milik UPT</option><option>Pinjam pakai</option><option>Kerja sama</option><option>Lainnya</option></Select>
        </Field>
        <Field label="Komoditas utama" htmlFor="l-kom"><Input id="l-kom" name="komoditas" maxLength={120} placeholder="Mis. padi, lele" /></Field>
        <Field label="Luas (hektare)" htmlFor="l-luas"><Input id="l-luas" name="luas" inputMode="decimal" /></Field>
        <Field label="Jarak dari UPT (km)" htmlFor="l-jarak"><Input id="l-jarak" name="jarak" inputMode="decimal" /></Field>
        <Field label="Daya tampung WB" htmlFor="l-daya" hint="Jumlah WB paling banyak yang aman bekerja di lokasi ini."><Input id="l-daya" name="daya" type="number" min={0} /></Field>
        <Field label="Penanggung jawab lokasi" htmlFor="l-pj"><Input id="l-pj" name="pj" maxLength={150} /></Field>
        <Field label="Keterangan" htmlFor="l-ket"><Input id="l-ket" name="ket" /></Field>
        <div className="space-y-1.5 sm:col-span-2">
          <p className="text-sm font-medium">Titik lokasi di peta</p>
          <p className="text-xs text-muted-foreground">Wajib untuk lokasi di luar UPT. Klik tepat di lahan pada citra satelit, pakai GPS saat berada di lokasi, cari nama tempat, atau tempel koordinat/tautan Google Maps.</p>
          <PilihTitik name="titik" pusat={pusat} />
        </div>
      </div>
    </ActionForm>
  );
}

export function FormImporWb({ kodeUpt }: { kodeUpt?: string }) {
  return (
    <ActionForm
      action={importInmates}
      submit="Masukkan banyak WB sekaligus"
      fields={{ teks: { s: "teks" }, ...(kodeUpt ? { kode_upt: { v: kodeUpt } } : {}) }}
      success="Data WB berhasil dimasukkan."
    >
      <Field label="Data warga binaan" htmlFor="wb-teks" hint="Satu baris per orang: nomor registrasi, lalu nama (dipisah koma, titik koma, atau tab). Yang sudah terdaftar dilewati.">
        <Textarea id="wb-teks" name="teks" rows={6} required placeholder={"AI-123456, Nama Lengkap\nAI-123457, Nama Lain"} />
      </Field>
    </ActionForm>
  );
}
