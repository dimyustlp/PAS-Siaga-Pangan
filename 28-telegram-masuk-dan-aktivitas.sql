-- 28. Notifikasi Telegram untuk setiap login dan setiap proses yang diinput di website.
--     Pesan utama yang sudah ada (keputusan, tahap 1 dan 4, status MERAH/KRITIS, gangguan, pengesahan,
--     alarm gelang, rekap harian) tetap seperti semula; fitur ini menambah pesan ringkas untuk proses lainnya.
--     Setiap grup dapat memilih menerima pesan login dan/atau pesan aktivitas.

alter table public.grup_telegram
  add column if not exists kirim_masuk boolean not null default true,
  add column if not exists kirim_aktivitas boolean not null default true;

-- Penahan pesan beruntun (mis. 6 indikator kesiapan disimpan sekaligus): satu pesan per jeda.
create table if not exists private.notif_jeda (kunci text primary key, terakhir timestamptz not null);

create or replace function private.label_peran(p public.user_role) returns text
language sql immutable set search_path = '' as $f$
  select case p
    when 'administrator' then 'Administrator'
    when 'pemantau_pusat' then 'Pemantau Pusat'
    when 'pemantau_kanwil' then 'Pemantau Kanwil'
    when 'ka_upt' then 'Ka.UPT'
    when 'kepala_pengamanan' then 'Kepala Pengamanan'
    when 'operator' then 'Operator UPT'
    when 'pengawal' then 'Pengawal Kegiatan'
  end
$f$;

-- Kirim ke grup sesuai cakupan (UPT, Kanwil, Direktorat) dan pilihan grup.
create or replace function private.notif_feed(p_jenis text, p_upt text, p_kanwil uuid, p_latihan boolean, p_teks text, p_markup jsonb default null)
returns void language plpgsql security definer set search_path = '' as $f$
declare
  g record;
  v_kw uuid := p_kanwil;
  v_pesan text;
begin
  if not coalesce((select p.telegram_aktif from public.pengaturan_aplikasi p limit 1), false) then return; end if;
  if p_upt is not null then
    select u.kanwil_id into v_kw from public.master_upt u where u.kode = private.norm_upt(p_upt);
  end if;
  v_pesan := case when coalesce(p_latihan, false) then '<b>[LATIHAN]</b> ' else '' end || p_teks;
  for g in
    select * from public.grup_telegram t
     where t.aktif
       and (not coalesce(p_latihan, false) or t.ikut_latihan)
       and case when p_jenis = 'masuk' then t.kirim_masuk else t.kirim_aktivitas end
       and ((t.tingkat = 'UPT' and p_upt is not null and t.kode_upt = private.norm_upt(p_upt))
         or (t.tingkat = 'Kanwil' and v_kw is not null and t.kanwil_id = v_kw)
         or t.tingkat = 'Direktorat')
  loop
    perform private.kirim_telegram(g.id, g.nama, g.chat_id, v_pesan, p_jenis, p_markup);
  end loop;
end
$f$;

-- Dipanggil website sesaat setelah pengguna berhasil masuk.
create or replace function public.catat_masuk(p_perangkat text default null) returns void
language plpgsql security definer set search_path = '' as $f$
declare
  p public.profiles%rowtype;
  v_tempat text;
  v_ok int;
  v_perangkat text := nullif(left(btrim(coalesce(p_perangkat, '')), 120), '');
begin
  select * into p from public.profiles where id = (select auth.uid());
  if p.id is null then return; end if;

  insert into public.audit_events (aktor_id, aktor_nama, aksi, sasaran_id, sasaran_nama, detail)
  values (p.id, p.full_name, 'Masuk ke sistem', p.id, p.full_name, jsonb_build_object('perangkat', v_perangkat));

  -- satu pesan per pengguna per 2 menit (mis. tombol Masuk ditekan dua kali)
  insert into private.notif_jeda as j (kunci, terakhir) values ('masuk:' || p.id, now())
  on conflict (kunci) do update set terakhir = now() where j.terakhir < now() - interval '2 minutes'
  returning 1 into v_ok;
  if v_ok is null then return; end if;
  delete from private.notif_jeda where terakhir < now() - interval '1 day';

  v_tempat := coalesce(
    (select u.nama from public.master_upt u where u.kode = private.norm_upt(p.kode_upt)),
    (select k.nama from public.master_kanwil k where k.id = p.kanwil_id),
    'Pusat (Direktorat Jenderal Pemasyarakatan)');

  perform private.notif_feed('masuk', p.kode_upt, p.kanwil_id, false,
    '🔐 <b>MASUK KE SISTEM</b>' || E'\n' ||
    private.pohon(array[
      private.itm('Nama', p.full_name),
      private.itm('Peran', private.label_peran(p.role)),
      private.itm('Unit kerja', v_tempat),
      private.itm('Perangkat', v_perangkat),
      private.itm('Waktu', private.hari_waktu(now()))
    ]),
    jsonb_build_object('inline_keyboard', jsonb_build_array(jsonb_build_array(private.btn('🌐 Buka PAS-SIAGA Pangan', private.app_url())))));
end
$f$;
revoke all on function public.catat_masuk(text) from public, anon;
grant execute on function public.catat_masuk(text) to authenticated;

-- Pesan ringkas untuk setiap proses. Argumen: [0] nama proses, [1] jeda detik (opsional).
create or replace function private.notif_aktivitas() returns trigger
language plpgsql security definer set search_path = '' as $f$
declare
  r jsonb := case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end;
  o jsonb := case when tg_op = 'UPDATE' then to_jsonb(old) end;
  v_label text := tg_argv[0];
  v_jeda int := coalesce(nullif(tg_argv[1], '')::int, 0);
  v_ikon text := case tg_op when 'INSERT' then '➕' when 'UPDATE' then '✏️' else '🗑' end;
  v_aksi text := case tg_op when 'INSERT' then 'baru' when 'UPDATE' then 'diperbarui' else 'dihapus' end;
  v_ubah text[];
  v_sesi uuid;
  v_keg uuid;
  v_upt text;
  v_lat boolean := false;
  a record;
  ds record;
  me record;
  v_detail text[] := '{}';
  v_ok int;
  v_url text;
  v_n int;
  v_m int;
begin
  if not coalesce((select p.telegram_aktif from public.pengaturan_aplikasi p limit 1), false) then return null; end if;
  select null::text as kode_kegiatan, null::text as kode_upt, false as latihan, null::text as jenis, null::text as lokasi into a;
  select null::uuid as activity_id, null::date as tanggal_sesi into ds;
  select null::text as full_name, null::public.user_role as role into me;

  -- Perubahan ikutan dari proses lain tidak dikirim ulang.
  if tg_table_name in ('daily_sessions', 'session_readiness', 'sesi_dokumen', 'master_inmates', 'activities') and pg_trigger_depth() > 1 then
    return null;
  end if;

  if tg_op = 'UPDATE' then
    select coalesce(array_agg(k order by k), '{}') into v_ubah
      from jsonb_object_keys(r) k
     where r->k is distinct from o->k
       and k not in ('updated_at', 'diubah_at', 'waktu_sistem', 'status_keamanan', 'disahkan_oleh', 'disahkan_at',
                     'catatan_pengesahan', 'diperiksa_at', 'rev_putus_at');
    if cardinality(v_ubah) = 0 then return null; end if;
  end if;

  -- Proses yang sudah punya pesan sendiri.
  if tg_table_name = 'tahap_pengawalan' and tg_op = 'INSERT' and (r->>'tahap')::int in (1, 4) then return null; end if;
  if tg_table_name = 'incidents' and tg_op = 'INSERT' then return null; end if;
  if tg_table_name = 'field_logs' and r->>'jenis_entri' in ('Gangguan', 'Naikkan status') then return null; end if;
  if tg_table_name = 'status_history' then
    if (private.status_rank((r->>'ke')::public.security_status) > private.status_rank((r->>'dari')::public.security_status)
        and private.status_rank((r->>'ke')::public.security_status) >= private.status_rank('MERAH'))
       or (private.status_rank((r->>'ke')::public.security_status) < private.status_rank((r->>'dari')::public.security_status)
        and private.status_rank((r->>'dari')::public.security_status) >= private.status_rank('MERAH')) then
      return null;
    end if;
  end if;

  -- Konteks: sesi, kegiatan, UPT.
  v_sesi := case when tg_table_name = 'daily_sessions' then (r->>'id')::uuid else (r->>'session_id')::uuid end;
  if v_sesi is null and tg_table_name = 'incidents' then v_sesi := (r->>'session_id')::uuid; end if;
  if v_sesi is not null then
    select s.activity_id, s.tanggal_sesi into ds from public.daily_sessions s where s.id = v_sesi;
    v_keg := ds.activity_id;
  end if;
  v_keg := coalesce(v_keg, case when tg_table_name = 'activities' then (r->>'id')::uuid else (r->>'activity_id')::uuid end);
  if v_keg is not null then
    select x.kode_kegiatan, x.kode_upt, x.latihan, x.jenis_kegiatan::text as jenis, l.nama as lokasi
      into a from public.activities x left join public.master_locations l on l.id = x.lokasi_id where x.id = v_keg;
    v_upt := a.kode_upt;
    v_lat := coalesce(a.latihan, false);
  end if;
  if tg_table_name = 'activities' then
    v_upt := r->>'kode_upt'; v_lat := coalesce((r->>'latihan')::boolean, false);
  end if;
  if tg_table_name = 'penilaian_tindak_lanjut' then
    select pe.kode_upt into v_upt from public.penilaian_evaluasi pe where pe.id = (r->>'penilaian_id')::uuid;
  end if;
  v_upt := coalesce(v_upt, r->>'kode_upt');

  -- Penahan pesan beruntun.
  if v_jeda > 0 then
    insert into private.notif_jeda as j (kunci, terakhir)
    values (tg_table_name || ':' || tg_op || ':' || coalesce(v_sesi::text, v_keg::text, v_upt, '-'), now())
    on conflict (kunci) do update set terakhir = now() where j.terakhir < now() - make_interval(secs => v_jeda)
    returning 1 into v_ok;
    if v_ok is null then return null; end if;
  end if;

  -- Judul dan rincian per proses.
  case tg_table_name
    when 'activities' then
      v_detail := array[private.itm('Jenis', r->>'jenis_kegiatan'), private.itm('Komoditas', r->>'komoditas'),
                        private.itm('Mulai', r->>'tanggal_mulai')];
    when 'daily_sessions' then
      if tg_op = 'INSERT' then
        v_detail := array[private.itm('WB direncanakan', r->>'jumlah_narapidana'), private.itm('Alat kerja', r->>'jumlah_alat_kerja'),
                          private.itm('Pengawal', array_to_string(array(select jsonb_array_elements_text(coalesce(r->'petugas_nama', '[]'::jsonb))), ', '))];
      elsif r->>'ditutup_at' is not null and o->>'ditutup_at' is null then
        v_ikon := '🔒'; v_label := 'Kegiatan ditutup'; v_aksi := '';
      elsif 'status_kesiapan' = any(v_ubah) and r->>'status_kesiapan' = 'Menunggu' then
        v_ikon := '📨'; v_label := 'Sesi diajukan untuk keputusan kesiapan'; v_aksi := '';
      elsif 'petugas_ids' = any(v_ubah) or 'petugas_nama' = any(v_ubah) then
        v_label := 'Penugasan pengawal'; v_aksi := 'diubah';
        v_detail := array[private.itm('Pengawal manual', array_to_string(array(select jsonb_array_elements_text(coalesce(r->'petugas_nama', '[]'::jsonb))), ', ')),
                          private.itm('Akun pengawal', jsonb_array_length(coalesce(r->'petugas_ids', '[]'::jsonb))::text)];
      else
        v_detail := array[private.itm('Isian yang berubah', replace(array_to_string(v_ubah, ', '), '_', ' '))];
      end if;
    when 'session_readiness' then
      select count(*) filter (where terpenuhi), count(*) into v_n, v_m from public.session_readiness where session_id = v_sesi;
      v_label := 'Indikator kesiapan'; v_aksi := 'diisi';
      v_detail := array[private.itm('Terpenuhi', v_n || ' dari ' || v_m || ' indikator')];
    when 'sesi_dokumen' then
      select count(*) filter (where tersedia), count(*) into v_n, v_m from public.sesi_dokumen where session_id = v_sesi;
      v_label := 'Dokumen persiapan'; v_aksi := 'diperbarui';
      v_detail := array[private.itm('Dokumen', 'butir ' || (r->>'kode')), private.itm('Lengkap', v_n || ' dari ' || v_m || ' dokumen'),
                        private.itm('Revisi', r->>'rev_status')];
    when 'session_inmates' then
      select count(*) into v_n from public.session_inmates where session_id = v_sesi;
      v_label := 'Daftar nominatif WB'; v_aksi := 'diperbarui';
      v_detail := array[private.itm('Jumlah WB terpilih', v_n::text)];
    when 'tahap_pengawalan' then
      v_ikon := '🚶'; v_label := 'Tahap ' || (r->>'tahap') || ' · ' || private.nama_tahap((r->>'tahap')::smallint); v_aksi := 'selesai';
      v_detail := array[private.itm('Jumlah WB', r->>'jumlah_wb'), private.itm('Jumlah alat', r->>'jumlah_alat')];
    when 'lampiran_tahap' then
      select count(*) into v_n from public.lampiran_tahap where session_id = v_sesi and tahap = (r->>'tahap')::smallint;
      v_ikon := '📎'; v_label := 'Foto/berkas tahap ' || (r->>'tahap'); v_aksi := 'diunggah';
      v_detail := array[private.itm('Lampiran tahap ini', v_n || ' berkas')];
    when 'field_logs' then
      v_ikon := '🗒'; v_label := 'Catatan lapangan'; v_aksi := '';
      v_detail := array[private.itm('Jenis', r->>'jenis_entri'), private.itm('Catatan', coalesce(r->'payload'->>'catatan', r->'payload'->>'keterangan')),
                        case when (r->>'susulan')::boolean then '<i>entri susulan</i>' end];
    when 'follow_ups' then
      v_label := 'Tindak lanjut';
      v_detail := array[private.itm('Uraian', r->>'uraian'), private.itm('Penanggung jawab', r->>'penanggung_jawab_nama'),
                        private.itm('Tenggat', r->>'tenggat'), private.itm('Status', r->>'status')];
    when 'incidents' then
      v_label := 'Gangguan'; v_aksi := 'diperbarui';
      v_detail := array[private.itm('Kategori', r->>'kategori_gangguan'), private.itm('Status', r->>'status_penyelesaian')];
    when 'status_history' then
      v_ikon := '🟡'; v_label := 'Status keamanan'; v_aksi := 'berubah';
      v_detail := array[private.itm('Perubahan', (r->>'dari') || ' → ' || (r->>'ke')), private.itm('Alasan', r->>'alasan')];
    when 'kontrol_alat' then
      v_label := 'Kontrol alat kerja';
      v_detail := array[private.itm('Alat', r->>'nama'), private.itm('Diserahkan', r->>'diserahkan'), private.itm('Kembali', r->>'kembali'),
                        private.itm('Selisih', r->>'selisih')];
    when 'pengembalian_sebagian' then
      v_label := 'Pengembalian sebagian WB';
      v_detail := array[private.itm('Jumlah WB', r->>'jumlah_wb'), private.itm('Jumlah alat', r->>'jumlah_alat'), private.itm('Penerima', r->>'penerima')];
    when 'petugas_sesi' then
      v_label := 'Petugas yang bertugas';
      v_detail := array[private.itm('Nama', r->>'nama'), private.itm('Seksi', r->>'seksi')];
    when 'perubahan_rencana' then
      v_label := 'Perubahan rencana';
      v_detail := array[private.itm('Bagian', r->>'bagian'), private.itm('Semula', r->>'nilai_awal'), private.itm('Menjadi', r->>'nilai_baru'),
                        private.itm('Alasan', r->>'alasan')];
    when 'hasil_pangan' then
      v_ikon := '🌾'; v_label := 'Hasil pangan';
      v_detail := array[private.itm('Komoditas', r->>'komoditas'), private.itm('Volume', (r->>'volume') || ' ' || coalesce(r->>'satuan', '')),
                        private.itm('Tanggal', r->>'tanggal')];
    when 'berita_pangan' then
      v_ikon := '📰'; v_label := 'Berita';
      v_detail := array[private.itm('Judul', r->>'judul'), private.itm('Kategori', r->>'kategori')];
    when 'berkas' then
      v_ikon := '📁'; v_label := 'Berkas';
      v_detail := array[private.itm('Judul', r->>'judul'), private.itm('Kategori', r->>'kategori')];
    when 'master_locations' then
      v_ikon := '📍'; v_label := 'Lokasi kegiatan';
      v_detail := array[private.itm('Lokasi', r->>'nama'), private.itm('Posisi', r->>'posisi')];
    when 'master_inmates' then
      select count(*) into v_n from public.master_inmates where kode_upt = r->>'kode_upt' and aktif;
      v_label := 'Data warga binaan'; v_aksi := 'diperbarui';
      v_detail := array[private.itm('WB aktif di UPT', v_n::text)];
    when 'penilaian_evaluasi' then
      v_ikon := '📊'; v_label := 'Penilaian pelaksanaan';
      v_detail := array[private.itm('Kegiatan/lokasi', r->>'kegiatan_lokasi'), private.itm('Status', r->>'status')];
    when 'penilaian_tindak_lanjut' then
      v_label := 'Tindak lanjut penilaian';
      v_detail := array[private.itm('Temuan', r->>'temuan'), private.itm('Selesai', case when (r->>'selesai')::boolean then 'ya' else 'belum' end)];
    when 'weekly_notes' then
      v_label := 'Catatan kendala mingguan';
      v_detail := array[private.itm('Kendala', r->>'kendala')];
    when 'gelang_unit' then
      v_label := 'Unit gelang';
      v_detail := array[private.itm('Unit', r->>'kode_unit'), private.itm('Zona', r->>'zona_nama')];
    when 'profiles' then
      v_ikon := '👤'; v_label := 'Akun pengguna';
      v_detail := array[private.itm('Nama', r->>'full_name'), private.itm('Peran', private.label_peran((r->>'role')::public.user_role)),
                        private.itm('Status', case when (r->>'is_active')::boolean then 'aktif' else 'nonaktif' end)];
    when 'petugas_upt' then
      v_label := 'Data petugas UPT';
      v_detail := array[private.itm('Nama', r->>'nama'), private.itm('Jabatan', r->>'jabatan')];
    when 'inventaris_upt' then
      v_label := 'Inventaris UPT';
      v_detail := array[private.itm('Barang', r->>'nama'), private.itm('Jumlah', r->>'jumlah')];
    when 'kelompok_kerja' then
      v_label := 'Kelompok kerja';
      v_detail := array[private.itm('Kelompok', r->>'nama')];
    when 'kondisi_awal' then
      v_label := 'Data kondisi awal';
    when 'risk_register' then
      v_label := 'Risiko dan mitigasi';
      v_detail := array[private.itm('Risiko', r->>'risiko'), private.itm('Status', r->>'status')];
    else null;
  end case;

  select pr.full_name, pr.role into me from public.profiles pr where pr.id = (select auth.uid());

  v_url := case when v_sesi is not null and tg_op <> 'DELETE' then private.app_url() || '/sesi/' || v_sesi
                when v_keg is not null and tg_op <> 'DELETE' then private.app_url() || '/rencana/' || v_keg end;

  perform private.notif_feed('aktivitas', v_upt, null, v_lat,
    v_ikon || ' <b>' || private.h(upper(btrim(v_label || ' ' || v_aksi))) || '</b>' || E'\n' ||
    private.pohon(array[
      private.itm('Oleh', coalesce(me.full_name || ' (' || private.label_peran(me.role) || ')', 'Sistem')),
      private.itm('UPT', (select u.nama from public.master_upt u where u.kode = private.norm_upt(v_upt))),
      private.itm('Kegiatan', case when a.kode_kegiatan is not null then a.kode_kegiatan || coalesce(' · ' || a.lokasi, '') end),
      private.itm('Sesi', case when ds.tanggal_sesi is not null then to_char(ds.tanggal_sesi, 'DD/MM/YYYY') end)
    ] || v_detail || array[private.itm('Waktu', private.hari_waktu(now()))]),
    case when v_url is not null then
      jsonb_build_object('inline_keyboard', jsonb_build_array(jsonb_build_array(private.btn('🔎 Lihat di website', v_url)))) end);
  return null;
exception when others then
  -- Notifikasi tidak boleh menggagalkan proses utama.
  raise warning 'notif_aktivitas %: %', tg_table_name, sqlerrm;
  return null;
end
$f$;

-- Pasang pada setiap tabel proses.
do $$
declare
  t record;
begin
  for t in select * from (values
    ('activities', 'Rencana kegiatan', 0, 'insert or update or delete'),
    ('daily_sessions', 'Sesi harian', 0, 'insert or update or delete'),
    ('session_readiness', 'Indikator kesiapan', 45, 'update'),
    ('sesi_dokumen', 'Dokumen persiapan', 45, 'update'),
    ('session_inmates', 'Daftar nominatif WB', 45, 'insert or delete'),
    ('tahap_pengawalan', 'Tahap pengawalan', 0, 'insert'),
    ('lampiran_tahap', 'Lampiran tahap', 60, 'insert'),
    ('field_logs', 'Catatan lapangan', 0, 'insert'),
    ('follow_ups', 'Tindak lanjut', 0, 'insert or update'),
    ('incidents', 'Gangguan', 0, 'insert or update'),
    ('status_history', 'Status keamanan', 0, 'insert'),
    ('kontrol_alat', 'Kontrol alat kerja', 30, 'insert or update'),
    ('pengembalian_sebagian', 'Pengembalian sebagian WB', 0, 'insert'),
    ('petugas_sesi', 'Petugas yang bertugas', 30, 'insert or delete'),
    ('perubahan_rencana', 'Perubahan rencana', 0, 'insert'),
    ('hasil_pangan', 'Hasil pangan', 0, 'insert or update or delete'),
    ('berita_pangan', 'Berita', 0, 'insert or update or delete'),
    ('berkas', 'Berkas', 0, 'insert or delete'),
    ('master_locations', 'Lokasi kegiatan', 0, 'insert or update or delete'),
    ('master_inmates', 'Data warga binaan', 120, 'insert or update or delete'),
    ('penilaian_evaluasi', 'Penilaian pelaksanaan', 0, 'insert or update'),
    ('penilaian_tindak_lanjut', 'Tindak lanjut penilaian', 30, 'insert or update'),
    ('weekly_notes', 'Catatan kendala mingguan', 0, 'insert or update'),
    ('gelang_unit', 'Unit gelang', 60, 'insert or update or delete'),
    ('profiles', 'Akun pengguna', 10, 'insert or update'),
    ('petugas_upt', 'Data petugas UPT', 60, 'insert or update or delete'),
    ('inventaris_upt', 'Inventaris UPT', 60, 'insert or update or delete'),
    ('kelompok_kerja', 'Kelompok kerja', 30, 'insert or update or delete'),
    ('kondisi_awal', 'Data kondisi awal', 60, 'insert or update'),
    ('risk_register', 'Risiko dan mitigasi', 30, 'insert or update')
  ) as v(tbl, label, jeda, ops)
  loop
    execute format('drop trigger if exists %I on public.%I', t.tbl || '_notif_aktivitas', t.tbl);
    execute format('create trigger %I after %s on public.%I for each row execute function private.notif_aktivitas(%L, %L)',
                   t.tbl || '_notif_aktivitas', t.ops, t.tbl, t.label, t.jeda::text);
  end loop;
end $$;
