"use client";

import Link from "next/link";
import { AlertTriangle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Tampilan ramah saat halaman gagal dimuat. Rincian teknis tidak ditampilkan kepada pengguna. */
export function LayarGalat({ ulangi, kode, beranda = "/" }: { ulangi: () => void; kode?: string; beranda?: string }) {
  return (
    <div className="mx-auto flex max-w-lg flex-col items-center gap-4 rounded-2xl border border-border bg-white/80 p-8 text-center shadow-sm">
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-status-kuning/20 text-[hsl(34_92%_30%)]">
        <AlertTriangle className="h-6 w-6" aria-hidden />
      </span>
      <div className="space-y-1.5">
        <h1 className="text-lg font-semibold">Halaman ini belum bisa ditampilkan</h1>
        <p className="text-sm text-muted-foreground">
          Biasanya karena sambungan internet terputus sebentar. Coba muat ulang. Bila masih terjadi, laporkan ke Administrator
          {kode ? <> dengan menyebut kode <span className="font-mono">{kode}</span></> : null}.
        </p>
      </div>
      <div className="flex flex-wrap justify-center gap-2">
        <Button type="button" onClick={ulangi}><RotateCcw className="h-4 w-4" aria-hidden />Coba lagi</Button>
        <Button asChild variant="outline"><Link href={beranda}>Kembali ke halaman awal</Link></Button>
      </div>
    </div>
  );
}
