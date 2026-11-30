"use client";

import * as React from "react";

/**
 * Lipatan yang baru memasang isinya (peta) setelah dibuka. Peramban hanya sanggup menjalankan
 * belasan peta sekaligus; tanpa ini, daftar lokasi yang panjang membuat peta tampil kosong.
 */
export function LipatanTitik({ ringkas, children }: { ringkas: React.ReactNode; children: React.ReactNode }) {
  const [buka, setBuka] = React.useState(false);
  return (
    <details className="rounded-xl border border-border bg-white/70" onToggle={(e) => setBuka((e.currentTarget as HTMLDetailsElement).open)}>
      <summary className="flex cursor-pointer flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3 text-sm">{ringkas}</summary>
      {buka && <div className="border-t border-border/60 p-4">{children}</div>}
    </details>
  );
}
