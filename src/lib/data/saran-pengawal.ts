import type { SupabaseClient } from "@supabase/supabase-js";

/** Nama pengawal yang pernah diketik manual di sesi sebelumnya (UPT Operator sendiri, dibatasi aturan akses), terbaru dulu. */
export async function ambilSaranNamaPengawal(supabase: SupabaseClient): Promise<string[]> {
  const { data } = await supabase
    .from("daily_sessions")
    .select("petugas_nama")
    .neq("petugas_nama", "{}")
    .order("created_at", { ascending: false })
    .limit(200);
  const lihat = new Set<string>();
  const hasil: string[] = [];
  for (const r of (data ?? []) as { petugas_nama: string[] | null }[]) {
    for (const n of r.petugas_nama ?? []) {
      const k = n.toLowerCase();
      if (!lihat.has(k)) {
        lihat.add(k);
        hasil.push(n);
      }
    }
  }
  return hasil.slice(0, 24);
}
