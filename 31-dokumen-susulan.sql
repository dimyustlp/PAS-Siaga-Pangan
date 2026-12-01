-- 31. Surat perintah dan rencana pengamanan dapat dilengkapi kapan saja (termasuk sesi berjalan/selesai).
-- Sebelumnya dokumen hanya bisa diunggah selama sesi masih tahap persiapan (aturan RLS sessions_update),
-- sehingga sesi yang sudah berjalan atau selesai tidak bisa dilengkapi.
-- Unggahan setelah tahap persiapan dicatat sebagai "susulan" beserta waktu dan pengunggahnya,
-- agar laporan ke pimpinan tetap jujur tentang kapan dokumen masuk ke sistem.

alter table public.daily_sessions
  add column if not exists dokumen_sp_susulan_at timestamptz,
  add column if not exists dokumen_rp_susulan_at timestamptz,
  add column if not exists dokumen_susulan_oleh uuid references public.profiles(id);

comment on column public.daily_sessions.dokumen_sp_susulan_at is 'Waktu surat perintah diunggah setelah sesi melewati tahap persiapan (susulan).';
comment on column public.daily_sessions.dokumen_rp_susulan_at is 'Waktu rencana pengamanan diunggah setelah sesi melewati tahap persiapan (susulan).';

-- Operator UPT (dan Administrator) boleh mengunggah berkas dokumen ke folder sesi.
drop policy if exists docs_insert on storage.objects;
create policy docs_insert on storage.objects for insert to authenticated
  with check (
    bucket_id = 'pas-siaga-documents'
    and (select private.app_role()) in ('operator'::public.user_role, 'administrator'::public.user_role)
    and private.can_view_session_text((storage.foldername(name))[1])
  );

create or replace function public.lampirkan_dokumen_sesi(p_session uuid, p_jenis text, p_path text)
returns text
language plpgsql
security definer
set search_path to ''
as $$
declare
  v_peran public.user_role := private.app_role();
  v_s public.daily_sessions;
  v_persiapan boolean;
  v_lama text;
begin
  if v_peran not in ('operator', 'administrator') then
    raise exception 'Hanya Operator UPT atau Administrator yang dapat melampirkan dokumen sesi.' using errcode = '42501';
  end if;
  if p_jenis not in ('surat_perintah', 'rencana_pengamanan') then
    raise exception 'Jenis dokumen tidak dikenal.' using errcode = '22023';
  end if;
  if not private.can_view_session(p_session) then
    raise exception 'Sesi ini di luar wilayah kerja Anda.' using errcode = '42501';
  end if;
  if p_path is null or p_path not like p_session::text || '/%' or p_path like '%..%' then
    raise exception 'Berkas ini bukan milik sesi ini.' using errcode = '22023';
  end if;
  if not exists (select 1 from storage.objects o where o.bucket_id = 'pas-siaga-documents' and o.name = p_path) then
    raise exception 'Berkas belum ditemukan di penyimpanan. Unggah ulang lalu coba lagi.' using errcode = '22023';
  end if;

  select * into v_s from public.daily_sessions where id = p_session for update;
  if not found then
    raise exception 'Sesi tidak ditemukan.' using errcode = '22023';
  end if;
  v_persiapan := v_s.status_kesiapan in ('Menunggu', 'Perbaiki Dulu', 'Ditunda') and v_s.ditutup_at is null;
  v_lama := case when p_jenis = 'surat_perintah' then v_s.dokumen_surat_perintah else v_s.dokumen_rencana_pengamanan end;

  -- Setelah tahap persiapan, dokumen yang sudah ada tidak boleh ditukar diam-diam; hanya yang kosong yang dilengkapi.
  if not v_persiapan and v_lama is not null then
    raise exception 'Dokumen ini sudah ada. Setelah sesi berjalan, dokumen tidak dapat diganti dari sini.' using errcode = '23514';
  end if;

  if p_jenis = 'surat_perintah' then
    update public.daily_sessions
       set dokumen_surat_perintah = p_path,
           dokumen_sp_susulan_at = case when v_persiapan then null else now() end,
           dokumen_susulan_oleh = case when v_persiapan then dokumen_susulan_oleh else auth.uid() end
     where id = p_session;
  else
    update public.daily_sessions
       set dokumen_rencana_pengamanan = p_path,
           dokumen_rp_susulan_at = case when v_persiapan then null else now() end,
           dokumen_susulan_oleh = case when v_persiapan then dokumen_susulan_oleh else auth.uid() end
     where id = p_session;
  end if;

  return case when v_persiapan then 'tersimpan' else 'susulan' end;
end
$$;

revoke all on function public.lampirkan_dokumen_sesi(uuid, text, text) from public, anon;
grant execute on function public.lampirkan_dokumen_sesi(uuid, text, text) to authenticated;

-- Dokumen wajib a sampai m: berkas pertama boleh dilengkapi kapan saja, dicatat susulan setelah tahap persiapan.
alter table public.sesi_dokumen add column if not exists susulan_at timestamptz;
comment on column public.sesi_dokumen.susulan_at is 'Waktu berkas diunggah setelah sesi melewati tahap persiapan (susulan).';

create or replace function public.lampirkan_dokumen_wajib(p_session uuid, p_kode text, p_path text, p_nama text default null, p_mime text default null, p_ukuran bigint default null)
returns text
language plpgsql
security definer
set search_path to ''
as $$
declare
  v_persiapan boolean := private.session_editable(p_session);
  v_ada text;
begin
  if private.app_role() not in ('operator', 'administrator') then
    raise exception 'Hanya Operator UPT atau Administrator yang dapat melampirkan dokumen.' using errcode = '42501';
  end if;
  if not private.can_view_session(p_session) then
    raise exception 'Sesi ini di luar wilayah kerja Anda.' using errcode = '42501';
  end if;
  if p_path is null or p_path not like p_session::text || '/%' or p_path like '%..%' then
    raise exception 'Berkas ini bukan milik sesi ini.' using errcode = '22023';
  end if;
  if not exists (select 1 from storage.objects o where o.bucket_id = 'pas-siaga-documents' and o.name = p_path) then
    raise exception 'Berkas belum ditemukan di penyimpanan. Unggah ulang lalu coba lagi.' using errcode = '22023';
  end if;
  select storage_path into v_ada from public.sesi_dokumen where session_id = p_session and kode = p_kode for update;
  if not found then
    raise exception 'Dokumen tidak ditemukan.' using errcode = '22023';
  end if;
  if v_ada is not null then
    raise exception 'Berkas dokumen ini sudah ada. Gunakan usulan revisi untuk menggantinya.' using errcode = '23514';
  end if;
  update public.sesi_dokumen
     set berlaku = true, tersedia = true, alasan_tb = null,
         storage_path = p_path, nama_berkas = left(p_nama, 200), mime = p_mime, ukuran_byte = p_ukuran,
         susulan_at = case when v_persiapan then null else now() end
   where session_id = p_session and kode = p_kode;
  return case when v_persiapan then 'tersimpan' else 'susulan' end;
end
$$;

revoke all on function public.lampirkan_dokumen_wajib(uuid, text, text, text, text, bigint) from public, anon;
grant execute on function public.lampirkan_dokumen_wajib(uuid, text, text, text, text, bigint) to authenticated;
