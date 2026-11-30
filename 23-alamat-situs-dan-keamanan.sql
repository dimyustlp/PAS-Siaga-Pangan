-- 23. Alamat website dapat diganti dari menu Administrator (persiapan pindah ke pas-siagapangan.id).
--     Tombol pada pesan Telegram membaca alamat ini, bukan alamat yang tertanam di kode.

alter table public.pengaturan_aplikasi
  add column if not exists app_url text not null default 'https://pas-siaga-pangan.vercel.app';

do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'pengaturan_app_url_https') then
    alter table public.pengaturan_aplikasi
      add constraint pengaturan_app_url_https check (app_url ~ '^https://[a-z0-9.-]+\.[a-z]{2,}$');
  end if;
end $$;

create or replace function private.app_url() returns text
language sql stable security definer set search_path = '' as $f$
  select coalesce((select p.app_url from public.pengaturan_aplikasi p limit 1), 'https://pas-siaga-pangan.vercel.app')
$f$;

create or replace function public.admin_atur_alamat_situs(p_url text) returns void
language plpgsql security definer set search_path = '' as $f$
begin
  if (select private.app_role()) is distinct from 'administrator' then
    raise exception 'Hanya Administrator yang dapat mengatur alamat website.' using errcode = '42501';
  end if;
  if p_url is null or p_url !~ '^https://[a-z0-9.-]+\.[a-z]{2,}$' then
    raise exception 'Alamat website harus diawali https:// tanpa garis miring di akhir.' using errcode = '22023';
  end if;
  update public.pengaturan_aplikasi set app_url = p_url;
  insert into public.audit_events (aktor_id, aktor_nama, aksi, detail)
  values ((select auth.uid()), (select full_name from public.profiles where id = (select auth.uid())),
          'Alamat website diubah', jsonb_build_object('app_url', p_url));
end $f$;

revoke all on function public.admin_atur_alamat_situs(text) from public, anon;
grant execute on function public.admin_atur_alamat_situs(text) to authenticated;
