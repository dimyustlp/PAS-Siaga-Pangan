/** Satu pengawal yang ditugaskan: nama lengkap dan NIP 18 angka. */
export type PengawalNip = { nama: string; nip: string };

/**
 * Menyatukan kolom petugas_nama dan petugas_nip (array sejajar) menjadi daftar pasangan.
 * Sengaja di modul biasa (bukan "use client") agar bisa dipanggil dari halaman server maupun komponen klien.
 */
export function pasanganPengawal(nama: string[] | null | undefined, nip: string[] | null | undefined): PengawalNip[] {
  return (nama ?? []).map((n, i) => ({ nama: n, nip: (nip ?? [])[i] ?? "" }));
}
