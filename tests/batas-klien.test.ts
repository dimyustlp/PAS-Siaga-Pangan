// Penjaga batas server–klien Next.js.
// Galat "Halaman ini belum bisa ditampilkan" (Desember 2026) terjadi karena halaman server memanggil
// fungsi biasa yang diekspor dari berkas "use client". Di server, ekspor berkas klien hanya boleh
// dipakai sebagai komponen (<Nama />), tidak boleh dipanggil sebagai fungsi. Uji ini menolak pola itu.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync, existsSync } from "node:fs";
import { join, dirname, resolve } from "node:path";

const AKAR = resolve(import.meta.dirname, "..");
const SRC = join(AKAR, "src");

function semuaBerkas(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) return semuaBerkas(p);
    return /\.(ts|tsx)$/.test(n) ? [p] : [];
  });
}

const arahan = (isi: string) => {
  const awal = isi.replace(/^(\s|\/\/[^\n]*\n|\/\*[\s\S]*?\*\/)*/, "");
  if (/^["']use client["']/.test(awal)) return "klien";
  if (/^["']use server["']/.test(awal)) return "server-action";
  return "biasa";
};

function cariModul(dari: string, sumber: string): string | null {
  let dasar: string;
  if (sumber.startsWith("@/")) dasar = join(SRC, sumber.slice(2));
  else if (sumber.startsWith(".")) dasar = resolve(dirname(dari), sumber);
  else return null;
  for (const c of [dasar, `${dasar}.ts`, `${dasar}.tsx`, join(dasar, "index.ts"), join(dasar, "index.tsx")]) {
    if (existsSync(c) && statSync(c).isFile()) return c;
  }
  return null;
}

type Impor = { nama: string[]; sumber: string };
function daftarImpor(isi: string): Impor[] {
  const hasil: Impor[] = [];
  const re = /import\s+(type\s+)?([\s\S]*?)\s+from\s+["']([^"']+)["']/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(isi))) {
    if (m[1]) continue; // import type { ... } aman
    const bagian = m[2];
    const nama: string[] = [];
    const bawaan = bagian.match(/^([A-Za-z_$][\w$]*)/);
    if (bawaan && !bagian.startsWith("{") && !bagian.startsWith("*")) nama.push(bawaan[1]);
    const kurawal = bagian.match(/\{([\s\S]*)\}/);
    if (kurawal) {
      kurawal[1].split(",").map((x) => x.trim()).filter(Boolean).forEach((x) => {
        if (x.startsWith("type ")) return;
        nama.push(x.split(/\s+as\s+/).pop()!.trim());
      });
    }
    hasil.push({ nama, sumber: m[3] });
  }
  return hasil;
}

const berkas = semuaBerkas(SRC).map((p) => ({ p, isi: readFileSync(p, "utf8") }));
const jenis = new Map(berkas.map((b) => [b.p, arahan(b.isi)]));
const rel = (p: string) => p.slice(AKAR.length + 1);

test("berkas server tidak mengimpor fungsi biasa dari berkas \"use client\"", () => {
  const salah: string[] = [];
  for (const b of berkas) {
    if (jenis.get(b.p) === "klien") continue;
    for (const imp of daftarImpor(b.isi)) {
      const tujuan = cariModul(b.p, imp.sumber);
      if (!tujuan || jenis.get(tujuan) !== "klien") continue;
      // Komponen React diawali huruf besar dan aman dipakai sebagai <Komponen />.
      imp.nama.filter((n) => !/^[A-Z]/.test(n)).forEach((n) => salah.push(`${rel(b.p)} mengimpor "${n}" dari ${rel(tujuan)}`));
    }
  }
  assert.deepEqual(salah, [], `Pindahkan fungsi berikut ke modul biasa (mis. src/lib/domain):\n${salah.join("\n")}`);
});

test("berkas \"use client\" tidak mengimpor modul khusus server", () => {
  const terlarang = [/^next\/headers$/, /^server-only$/, /^@\/lib\/supabase\/server$/, /^@\/lib\/auth$/];
  const salah: string[] = [];
  for (const b of berkas) {
    if (jenis.get(b.p) !== "klien") continue;
    for (const imp of daftarImpor(b.isi)) {
      if (terlarang.some((r) => r.test(imp.sumber))) salah.push(`${rel(b.p)} mengimpor ${imp.sumber}`);
    }
  }
  assert.deepEqual(salah, []);
});

test("halaman server tidak meneruskan fungsi biasa sebagai prop ke komponen klien", () => {
  // Pola umum galat produksi: onX={() => ...} atau render={fn} pada halaman server (page.tsx/layout.tsx tanpa "use client").
  const salah: string[] = [];
  for (const b of berkas) {
    if (!/\/(page|layout)\.tsx$/.test(b.p) || jenis.get(b.p) !== "biasa") continue;
    const m = b.isi.match(/\s(on[A-Z]\w*)=\{\s*(\([^)]*\)|[a-z]\w*)\s*=>/g);
    if (m) salah.push(`${rel(b.p)}: ${m.map((x) => x.trim()).join(", ")}`);
  }
  assert.deepEqual(salah, []);
});
