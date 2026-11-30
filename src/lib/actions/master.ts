"use server";

import { revalidatePath } from "next/cache";
import { authorize, fail, success, zodFail, type ActionResult } from "./_shared";
import { bacaTitik, inmateSchema, locationSchema } from "@/lib/validations/planning";
import { isUniqueViolation, mapDbError } from "@/lib/errors";

const DITOLAK = "Hanya Administrator atau Operator UPT yang dapat mengelola data induk.";

export async function createLocation(input: unknown): Promise<ActionResult<{ id: string }>> {
  const auth = await authorize(["administrator", "operator"]);
  if (!auth.ok) return fail(auth.error);
  const parsed = locationSchema.safeParse(input);
  if (!parsed.success) return zodFail(parsed.error);

  const { kode_upt, ...isi } = parsed.data;
  if (auth.role === "administrator" && !kode_upt) return fail("Pilih UPT pemilik lokasi.");
  const { data, error } = await auth.supabase
    .from("master_locations")
    .insert({ ...isi, ...(auth.role === "administrator" ? { kode_upt } : {}) })
    .select("id")
    .single();
  if (error) {
    if (isUniqueViolation(error)) return fail("Kode lokasi sudah dipakai.");
    return fail(mapDbError(error, DITOLAK));
  }
  revalidatePath("/kegiatan");
  revalidatePath("/data-induk");
  return success({ id: data.id });
}

export async function createInmate(input: unknown): Promise<ActionResult<{ id: string }>> {
  const auth = await authorize(["administrator", "operator"]);
  if (!auth.ok) return fail(auth.error);
  const parsed = inmateSchema.safeParse(input);
  if (!parsed.success) return zodFail(parsed.error);

  const { data, error } = await auth.supabase.from("master_inmates").insert(parsed.data).select("id").single();
  if (error) {
    if (isUniqueViolation(error)) return fail("Nomor registrasi sudah terdaftar.");
    return fail(mapDbError(error, DITOLAK));
  }
  revalidatePath("/kegiatan");
  revalidatePath("/data-induk");
  return success({ id: data.id });
}

/** Impor banyak WB sekaligus (satu per baris: nomor registrasi dan nama). Baris yang sudah terdaftar dilewati. */
export async function importInmates(input: unknown): Promise<ActionResult<{ ditambah: number; dilewati: number; salah: string[] }>> {
  const auth = await authorize(["administrator", "operator"]);
  if (!auth.ok) return fail(auth.error);
  const teks = typeof (input as { teks?: unknown })?.teks === "string" ? (input as { teks: string }).teks : "";
  const kodeUpt = typeof (input as { kode_upt?: unknown })?.kode_upt === "string" ? (input as { kode_upt: string }).kode_upt.trim() : "";
  if (auth.role === "administrator" && !kodeUpt) return fail("Pilih UPT tempat warga binaan ini.");
  const baris = teks.split(/\r?\n/).map((b) => b.trim()).filter(Boolean);
  if (baris.length === 0) return fail("Tempel minimal satu baris data.");
  if (baris.length > 1000) return fail("Maksimal 1000 baris sekali masuk.");

  const valid: { nomor_registrasi: string; nama: string }[] = [];
  const salah: string[] = [];
  const lihat = new Set<string>();
  for (const b of baris) {
    const bagian = b.split(/[\t;|,]/).map((x) => x.trim());
    const p = inmateSchema.safeParse({ nomor_registrasi: bagian[0], nama: bagian.slice(1).join(" ") });
    if (!p.success || lihat.has(p.data.nomor_registrasi)) salah.push(b);
    else {
      lihat.add(p.data.nomor_registrasi);
      valid.push(p.data);
    }
  }
  if (valid.length === 0) return fail(`Tidak ada baris yang valid. Format: nomor registrasi, lalu nama (dipisah koma, titik koma, atau tab).`);

  const { data: ada } = await auth.supabase.from("master_inmates").select("nomor_registrasi").in("nomor_registrasi", valid.map((v) => v.nomor_registrasi));
  const sudah = new Set((ada ?? []).map((a) => a.nomor_registrasi));
  const baru = valid.filter((v) => !sudah.has(v.nomor_registrasi));
  if (baru.length > 0) {
    const { error } = await auth.supabase
      .from("master_inmates")
      .insert(auth.role === "administrator" ? baru.map((b) => ({ ...b, kode_upt: kodeUpt })) : baru);
    if (error) return fail(mapDbError(error, DITOLAK));
  }
  revalidatePath("/kegiatan");
  revalidatePath("/data-induk");
  return success({ ditambah: baru.length, dilewati: valid.length - baru.length, salah: salah.slice(0, 5) });
}

/** Mengatur titik koordinat lokasi yang sudah terdaftar. Operator hanya untuk lokasi UPT-nya sendiri. */
export async function ubahTitikLokasi(input: unknown): Promise<ActionResult> {
  const auth = await authorize(["administrator", "operator"]);
  if (!auth.ok) return fail(auth.error);
  const v = (input ?? {}) as { id?: unknown; titik?: unknown };
  const id = typeof v.id === "string" && /^[0-9a-f-]{36}$/i.test(v.id) ? v.id : null;
  if (!id) return fail("Lokasi tidak dikenali.");
  const t = bacaTitik(typeof v.titik === "string" ? v.titik : "");
  if (t === "salah") return fail("Titik tidak terbaca atau berada di luar Indonesia.");
  let q = auth.supabase.from("master_locations").update({ latitude: t?.lat ?? null, longitude: t?.lng ?? null }).eq("id", id);
  if (auth.role === "operator") {
    const { data: p } = await auth.supabase.from("profiles").select("kode_upt").eq("id", auth.userId).maybeSingle();
    q = q.eq("kode_upt", (p?.kode_upt ?? "-").toUpperCase().replace(/[^A-Z0-9]/g, ""));
  }
  const { data, error } = await q.select("id");
  if (error) return fail(mapDbError(error, DITOLAK));
  if (!data?.length) return fail("Lokasi tidak ditemukan atau bukan milik UPT Anda.");
  revalidatePath("/data-induk");
  revalidatePath("/peta");
  return success();
}
