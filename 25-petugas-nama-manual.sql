-- Pengawal bertugas bisa diketik manual (tanpa akun). Sudah diterapkan ke database.
alter table public.daily_sessions add column if not exists petugas_nama text[] not null default '{}';

alter table public.daily_sessions drop constraint if exists daily_sessions_petugas_check;
alter table public.daily_sessions add constraint daily_sessions_petugas_check
  check (cardinality(petugas_ids) + cardinality(petugas_nama) >= 1);

alter table public.daily_sessions drop constraint if exists daily_sessions_petugas_nama_ok;
alter table public.daily_sessions add constraint daily_sessions_petugas_nama_ok
  check (cardinality(petugas_nama) <= 20);

-- RPC ubah_penugasan_sesi(p_session uuid, p_petugas uuid[], p_nama text[] default '{}'):
-- hanya Operator, UPT sama, nama dirapikan dan dibuat unik, total pengawal 1 sampai 20.
