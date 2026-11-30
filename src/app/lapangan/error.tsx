"use client";

import { LayarGalat } from "@/components/shared/layar-galat";

export default function GalatLapangan({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="px-4 py-8">
      <LayarGalat ulangi={reset} kode={error.digest} beranda="/lapangan" />
      <p className="mx-auto mt-4 max-w-lg text-center text-xs text-muted-foreground">Catatan yang sudah Anda simpan di HP tetap aman dan akan dikirim saat sinyal kembali.</p>
    </div>
  );
}
