"use client";

import { signOut } from "@/lib/actions/auth";

/**
 * Formulir keluar. Sebelum sesi diakhiri, salinan daftar WB dan halaman lapangan yang tersimpan
 * di perangkat dihapus, karena satu akun (terutama Pengawal) bisa dipakai bergantian di HP yang sama.
 * Antrean catatan yang belum terkirim TIDAK dihapus agar data lapangan tidak hilang.
 */
export function FormKeluar({ children }: { children: React.ReactNode }) {
  function bersihkan() {
    try {
      const hapus: string[] = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith("pas-siaga:nominatif:")) hapus.push(k);
      }
      hapus.forEach((k) => localStorage.removeItem(k));
    } catch {
      /* penyimpanan tidak tersedia: abaikan */
    }
    try {
      navigator.serviceWorker?.controller?.postMessage("bersihkan");
    } catch {
      /* abaikan */
    }
  }
  return (
    <form action={signOut} onSubmit={bersihkan}>
      {children}
    </form>
  );
}
