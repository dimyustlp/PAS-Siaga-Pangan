import type { SupabaseClient } from "@supabase/supabase-js";

export type SaranPengawal = { nama: string; nip: string };

/**
 * Pengawal yang pernah bertugas di UPT Operator (dibatasi aturan akses), terbaru dulu:
 * nama + NIP dari penugasan sesi dan dari petugas yang dicatat di lapangan.
 */
export async function ambilSaranNamaPengawal(supabase: SupabaseClient): Promise<SaranPengawal[]> {
  const [sesi, catat] = await Promise.all([
    supabase.from("daily_sessions").select("petugas_nama,petugas_nip").neq("petugas_nama", "{}").order("created_at", { ascending: false }).limit(200),
    supabase.from("petugas_sesi").select("nama,nip").not("nip", "is", null).order("created_at", { ascending: false }).limit(200),
  ]);
  const lihat = new Set<string>();
  const hasil: SaranPengawal[] = [];
  const tambah = (nama: string | null | undefined, nip: string | null | undefined) => {
    const k = (nip ?? "").replace(/\D/g, "");
    const n = (nama ?? "").trim();
    if (k.length !== 18 || n.length < 3 || lihat.has(k)) return;
    lihat.add(k);
    hasil.push({ nama: n, nip: k });
  };
  for (const r of (sesi.data ?? []) as { petugas_nama: string[] | null; petugas_nip: string[] | null }[]) {
    (r.petugas_nama ?? []).forEach((n, i) => tambah(n, (r.petugas_nip ?? [])[i]));
  }
  for (const r of (catat.data ?? []) as { nama: string; nip: string | null }[]) tambah(r.nama, r.nip);
  return hasil.slice(0, 30);
}
