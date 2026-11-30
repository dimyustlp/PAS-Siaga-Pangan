"use client";

import { LayarGalat } from "@/components/shared/layar-galat";

export default function GalatDasbor({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <LayarGalat ulangi={reset} kode={error.digest} />;
}
