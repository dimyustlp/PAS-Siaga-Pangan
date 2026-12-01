-- 27. Domain resmi pas-siagapangan.id (1 Desember 2026).
--     pas-siagapangan.web.id dan www.* dialihkan permanen (308) ke pas-siagapangan.id oleh Vercel.
alter table public.pengaturan_aplikasi alter column app_url set default 'https://pas-siagapangan.id';
update public.pengaturan_aplikasi set app_url = 'https://pas-siagapangan.id';

create or replace function private.app_url() returns text
language sql stable security definer set search_path = '' as $f$
  select coalesce((select p.app_url from public.pengaturan_aplikasi p limit 1), 'https://pas-siagapangan.id')
$f$;
