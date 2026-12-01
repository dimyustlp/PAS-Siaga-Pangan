-- 29. Pesan Telegram menyebut pengawal kegiatan: akun Pengawal yang ditugaskan, nama yang diketik manual
--     saat membuat sesi, dan nama petugas yang dicatat di lapangan. Nama yang sama hanya ditulis sekali.

create or replace function private.pengawal_sesi(p_session uuid)
returns table (nama text, nip text, seksi text, sumber text, urut int)
language sql stable security definer set search_path = '' as $f$
  with dicatat as (
    select btrim(p.nama) as nama, nullif(btrim(p.nip), '') as nip, nullif(btrim(p.seksi), '') as seksi,
           'dicatat' as sumber, 1 as grup, p.created_at as t
      from public.petugas_sesi p where p.session_id = p_session
  ), akun as (
    select btrim(pr.full_name), nullif(btrim(pr.nip), ''), null::text, 'akun', 2, null::timestamptz
      from public.daily_sessions ds
      cross join lateral unnest(ds.petugas_ids) with ordinality as x(id, o)
      join public.profiles pr on pr.id = x.id
     where ds.id = p_session
  ), manual as (
    select btrim(x.n), null::text, null::text, 'manual', 3, null::timestamptz
      from public.daily_sessions ds
      cross join lateral unnest(ds.petugas_nama) as x(n)
     where ds.id = p_session
  ), semua as (
    select * from dicatat union all select * from akun union all select * from manual
  ), unik as (
    select distinct on (lower(regexp_replace(s.nama, '\s+', ' ', 'g'))) s.*
      from semua s where s.nama <> ''
     order by lower(regexp_replace(s.nama, '\s+', ' ', 'g')), s.grup
  )
  select u.nama, u.nip, u.seksi, u.sumber, (row_number() over (order by u.grup, u.t nulls last, u.nama))::int
    from unik u
$f$;

-- Daftar bertingkat untuk pesan utama (keputusan, tahap, status, pengesahan).
create or replace function private.petugas_daftar(p_session uuid, p_awalan text default '│  • ')
returns text language sql stable security definer set search_path = '' as $f$
  select string_agg(
           p_awalan || private.h(g.nama)
           || case when g.nip is not null then ' (NIP ' || private.h(g.nip) || ')' else '' end
           || case when g.seksi is not null then ' · ' || private.h(g.seksi) else '' end
           || case g.sumber when 'akun' then ' · ditugaskan (akun Pengawal)'
                            when 'manual' then ' · ditugaskan (input manual)'
                            else '' end,
           E'\n' order by g.urut)
    from private.pengawal_sesi(p_session) g
$f$;

create or replace function private.daftar_petugas(p_session uuid)
returns text language sql stable security definer set search_path = '' as $f$
  select coalesce(string_agg(
           private.h(g.nama)
           || case when g.nip is not null then ' (NIP ' || private.h(g.nip) || ')' else '' end
           || case when g.seksi is not null then ', ' || private.h(g.seksi) else '' end
           || case g.sumber when 'manual' then ' (input manual)' else '' end,
           '; ' order by g.urut), 'belum ada pengawal yang ditugaskan atau dicatat')
    from private.pengawal_sesi(p_session) g
$f$;

-- Rasio pengawalan memakai petugas yang dicatat di lapangan; bila belum ada, memakai pengawal yang ditugaskan.
create or replace function private.jumlah_petugas(p_session uuid)
returns integer language sql stable security definer set search_path = '' as $f$
  select coalesce(nullif((select count(*)::int from public.petugas_sesi where session_id = p_session), 0),
                  (select count(*)::int from private.pengawal_sesi(p_session)))
$f$;

-- Satu baris ringkas untuk pesan aktivitas.
create or replace function private.pengawal_ringkas(p_session uuid)
returns text language sql stable security definer set search_path = '' as $f$
  select string_agg(g.nama || case when g.sumber = 'manual' then ' (manual)' else '' end, ', ' order by g.urut)
    from private.pengawal_sesi(p_session) g
$f$;

-- Pesan aktivitas: tambah baris "Pengawal" untuk setiap proses yang terkait sesi.
do $$
declare
  d text := pg_get_functiondef('private.notif_aktivitas()'::regprocedure);
  a text := 'private.itm(''Sesi'', case when ds.tanggal_sesi is not null then to_char(ds.tanggal_sesi, ''DD/MM/YYYY'') end)';
begin
  if position('pengawal_ringkas' in d) = 0 then
    if position(a in d) = 0 then raise exception 'Penanda baris Sesi tidak ditemukan'; end if;
    d := replace(d, a, a || E',\n      private.itm(''Pengawal'', case when v_sesi is not null then private.pengawal_ringkas(v_sesi) end)');
    -- baris pengawal lama pada sesi baru dan penugasan tidak diperlukan lagi
    d := replace(d, E'private.itm(''Pengawal'', array_to_string(array(select jsonb_array_elements_text(coalesce(r->''petugas_nama'', ''[]''::jsonb))), '', ''))', 'null');
    d := replace(d, E'private.itm(''Pengawal manual'', array_to_string(array(select jsonb_array_elements_text(coalesce(r->''petugas_nama'', ''[]''::jsonb))), '', ''))', 'null');
    d := replace(d, E',\n                          private.itm(''Akun pengawal'', jsonb_array_length(coalesce(r->''petugas_ids'', ''[]''::jsonb))::text)', '');
    execute d;
  end if;
end $$;
