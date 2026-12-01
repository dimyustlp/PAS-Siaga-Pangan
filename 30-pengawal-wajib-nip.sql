-- 30. Setiap pengawal wajib diisi dengan nama lengkap dan NIP (18 angka).
--     Berlaku untuk pengawal yang ditugaskan saat membuat/mengubah sesi dan untuk petugas yang dicatat di lapangan.
--     Akun Pengawal tetap boleh dipilih sebagai akun pengisi di lapangan, tetapi tidak menggantikan nama dan NIP.

alter table public.daily_sessions add column if not exists petugas_nip text[] not null default '{}';
update public.daily_sessions
   set petugas_nip = array_fill(''::text, array[cardinality(petugas_nama)])
 where cardinality(petugas_nip) <> cardinality(petugas_nama);

do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'daily_sessions_petugas_nip_sejajar') then
    alter table public.daily_sessions add constraint daily_sessions_petugas_nip_sejajar
      check (cardinality(petugas_nip) = cardinality(petugas_nama));
  end if;
end $$;

create or replace function private.nip_bersih(p text) returns text
language sql immutable set search_path = '' as $f$ select regexp_replace(coalesce(p, ''), '\D', '', 'g') $f$;

-- Penjaga pada sesi: dijalankan saat sesi dibuat atau daftar pengawalnya diubah.
create or replace function private.wajib_pengawal_nip() returns trigger
language plpgsql set search_path = '' as $f$
declare
  v_nama text[];
  v_nip text[];
begin
  if tg_op = 'UPDATE' and new.petugas_nama is not distinct from old.petugas_nama
     and new.petugas_nip is not distinct from old.petugas_nip
     and new.petugas_ids is not distinct from old.petugas_ids then
    return new;
  end if;
  select coalesce(array_agg(regexp_replace(btrim(n), '\s+', ' ', 'g') order by o), '{}'),
         coalesce(array_agg(private.nip_bersih(new.petugas_nip[o]) order by o), '{}')
    into v_nama, v_nip
    from unnest(new.petugas_nama) with ordinality as t(n, o);
  if cardinality(v_nama) < 1 then
    raise exception 'Isi minimal satu pengawal dengan nama lengkap dan NIP.' using errcode = '23514';
  end if;
  if exists (select 1 from unnest(v_nama) n where char_length(n) < 3) then
    raise exception 'Nama pengawal wajib ditulis lengkap (minimal 3 huruf).' using errcode = '23514';
  end if;
  if exists (select 1 from unnest(v_nip) x where x !~ '^[0-9]{18}$') then
    raise exception 'NIP pengawal wajib diisi 18 angka.' using errcode = '23514';
  end if;
  if (select count(distinct x) from unnest(v_nip) x) <> cardinality(v_nip) then
    raise exception 'Ada NIP pengawal yang ditulis dua kali.' using errcode = '23514';
  end if;
  new.petugas_nama := v_nama;
  new.petugas_nip := v_nip;
  return new;
end
$f$;
drop trigger if exists daily_sessions_wajib_nip on public.daily_sessions;
create trigger daily_sessions_wajib_nip before insert or update on public.daily_sessions
  for each row execute function private.wajib_pengawal_nip();

-- Penjaga pada petugas yang dicatat di lapangan.
create or replace function private.wajib_petugas_nip() returns trigger
language plpgsql set search_path = '' as $f$
begin
  new.nip := private.nip_bersih(new.nip);
  if new.nip !~ '^[0-9]{18}$' then
    raise exception 'NIP petugas wajib diisi 18 angka.' using errcode = '23514';
  end if;
  return new;
end
$f$;
drop trigger if exists petugas_sesi_wajib_nip on public.petugas_sesi;
create trigger petugas_sesi_wajib_nip before insert or update of nip on public.petugas_sesi
  for each row execute function private.wajib_petugas_nip();

-- Penugasan dari halaman Rencana: nama dan NIP dikirim berpasangan.
drop function if exists public.ubah_penugasan_sesi(uuid, uuid[], text[]);
create or replace function public.ubah_penugasan_sesi(p_session uuid, p_petugas uuid[], p_nama text[] default '{}', p_nip text[] default '{}')
returns void language plpgsql security definer set search_path = '' as $f$
declare v_upt text; v_ids uuid[];
begin
  if (select private.app_role()) is distinct from 'operator' then
    raise exception 'Hanya Operator UPT yang dapat menugaskan pengawal.' using errcode = '42501';
  end if;
  select a.kode_upt into v_upt from public.daily_sessions s join public.activities a on a.id = s.activity_id
   where s.id = p_session and s.ditutup_at is null;
  if v_upt is null then raise exception 'Sesi tidak ditemukan atau sudah ditutup.' using errcode = 'P0002'; end if;
  if private.my_upt() is distinct from private.norm_upt(v_upt) then
    raise exception 'Sesi ini milik UPT lain.' using errcode = '42501';
  end if;
  if cardinality(coalesce(p_nama, '{}')) <> cardinality(coalesce(p_nip, '{}')) then
    raise exception 'Setiap pengawal wajib punya nama lengkap dan NIP.' using errcode = '22023';
  end if;
  if cardinality(coalesce(p_nama, '{}')) > 20 then raise exception 'Maksimal 20 pengawal.' using errcode = '22023'; end if;
  select coalesce(array_agg(distinct x), '{}') into v_ids from unnest(coalesce(p_petugas, '{}')) x;
  update public.daily_sessions
     set petugas_ids = v_ids, petugas_nama = coalesce(p_nama, '{}'), petugas_nip = coalesce(p_nip, '{}')
   where id = p_session;
end
$f$;
revoke all on function public.ubah_penugasan_sesi(uuid, uuid[], text[], text[]) from public, anon;
grant execute on function public.ubah_penugasan_sesi(uuid, uuid[], text[], text[]) to authenticated;

-- Daftar pengawal untuk pesan Telegram: nama + NIP. Akun Pengawal hanya dipakai bila belum ada nama sama sekali (data lama).
create or replace function private.pengawal_sesi(p_session uuid)
returns table (nama text, nip text, seksi text, sumber text, urut int)
language sql stable security definer set search_path = '' as $f$
  with dicatat as (
    select btrim(p.nama) as nama, nullif(private.nip_bersih(p.nip), '') as nip, nullif(btrim(p.seksi), '') as seksi,
           'dicatat' as sumber, 1 as grup, p.created_at as t
      from public.petugas_sesi p where p.session_id = p_session
  ), manual as (
    select btrim(x.n), nullif(private.nip_bersih(ds.petugas_nip[x.o]), ''), null::text, 'manual', 2, null::timestamptz
      from public.daily_sessions ds
      cross join lateral unnest(ds.petugas_nama) with ordinality as x(n, o)
     where ds.id = p_session
  ), akun as (
    select btrim(pr.full_name), nullif(private.nip_bersih(pr.nip), ''), null::text, 'akun', 3, null::timestamptz
      from public.daily_sessions ds
      cross join lateral unnest(ds.petugas_ids) as x(id)
      join public.profiles pr on pr.id = x.id
     where ds.id = p_session
       and not exists (select 1 from dicatat) and not exists (select 1 from manual)
  ), semua as (
    select * from dicatat union all select * from manual union all select * from akun
  ), unik as (
    select distinct on (coalesce(s.nip, lower(regexp_replace(s.nama, '\s+', ' ', 'g')))) s.*
      from semua s where s.nama <> ''
     order by coalesce(s.nip, lower(regexp_replace(s.nama, '\s+', ' ', 'g'))), s.grup
  )
  select u.nama, u.nip, u.seksi, u.sumber, (row_number() over (order by u.grup, u.t nulls last, u.nama))::int
    from unik u
$f$;

create or replace function private.petugas_daftar(p_session uuid, p_awalan text default '│  • ')
returns text language sql stable security definer set search_path = '' as $f$
  select string_agg(
           p_awalan || private.h(g.nama)
           || case when g.nip is not null then ' (NIP ' || g.nip || ')' else '' end
           || case when g.seksi is not null then ' · ' || private.h(g.seksi) else '' end
           || case g.sumber when 'manual' then ' · ditugaskan' when 'akun' then ' · akun Pengawal' else '' end,
           E'\n' order by g.urut)
    from private.pengawal_sesi(p_session) g
$f$;

create or replace function private.pengawal_ringkas(p_session uuid)
returns text language sql stable security definer set search_path = '' as $f$
  select string_agg(g.nama || case when g.nip is not null then ' (NIP ' || g.nip || ')' else '' end, ', ' order by g.urut)
    from private.pengawal_sesi(p_session) g
$f$;

-- Pesan aktivitas: perubahan NIP pengawal juga dianggap penugasan.
do $$
declare d text := pg_get_functiondef('private.notif_aktivitas()'::regprocedure);
begin
  d := replace(d, 'elsif ''petugas_ids'' = any(v_ubah) or ''petugas_nama'' = any(v_ubah) then',
                  'elsif ''petugas_ids'' = any(v_ubah) or ''petugas_nama'' = any(v_ubah) or ''petugas_nip'' = any(v_ubah) then');
  execute d;
end $$;
