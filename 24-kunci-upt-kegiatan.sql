-- 24. Kegiatan terkunci ke UPT pembuatnya.
-- Celah: bila kode_kegiatan dikirim sendiri oleh klien, kode_upt tidak dipaksa ke UPT Operator,
-- dan lokasi_id boleh menunjuk lokasi milik UPT lain.

drop policy if exists activities_insert on public.activities;
create policy activities_insert on public.activities for insert to authenticated
  with check ((select private.app_role()) = 'operator'
              and created_by = (select auth.uid())
              and private.can_view_upt(kode_upt));

create or replace function private.guard_upt_kegiatan()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare v_upt text;
begin
  if current_user in ('authenticated', 'anon') then
    if tg_op = 'INSERT' then
      new.kode_upt := coalesce(private.my_upt(), new.kode_upt);
    elsif new.kode_upt is distinct from old.kode_upt then
      raise exception 'UPT kegiatan tidak boleh diubah.' using errcode = '42501';
    end if;
  end if;
  if new.lokasi_id is not null and (tg_op = 'INSERT' or new.lokasi_id is distinct from old.lokasi_id) then
    select l.kode_upt into v_upt from public.master_locations l where l.id = new.lokasi_id;
    if private.norm_upt(v_upt) is distinct from private.norm_upt(new.kode_upt) then
      raise exception 'Lokasi harus milik UPT yang sama dengan kegiatan.' using errcode = '22023';
    end if;
  end if;
  return new;
end
$$;

drop trigger if exists activities_upt_kunci on public.activities;
-- Nama diawali "activities_u" supaya berjalan sesudah activities_kode (urutan abjad).
create trigger activities_upt_kunci before insert or update on public.activities
  for each row execute function private.guard_upt_kegiatan();
