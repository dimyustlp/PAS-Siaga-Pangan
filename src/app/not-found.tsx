import Link from "next/link";

export const metadata = { title: "Halaman tidak ditemukan" };

export default function TidakDitemukan() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F8FAFC] px-4">
      <div className="max-w-md space-y-4 rounded-2xl border border-border bg-white p-8 text-center shadow-sm">
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-muted-foreground">404</p>
        <h1 className="text-xl font-semibold">Halaman tidak ditemukan</h1>
        <p className="text-sm text-muted-foreground">Alamat yang Anda buka tidak ada atau sudah dipindahkan. Data yang Anda cari mungkin juga sudah dihapus.</p>
        <Link href="/" className="inline-flex rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">Kembali ke halaman awal</Link>
      </div>
    </main>
  );
}
