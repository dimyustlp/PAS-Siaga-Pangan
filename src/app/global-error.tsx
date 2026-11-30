"use client";

/** Penyelamat terakhir bila tata letak utama gagal dimuat. Sengaja tanpa komponen lain. */
export default function GalatGlobal({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="id">
      <body style={{ fontFamily: "system-ui, sans-serif", background: "#f5f7f6", margin: 0 }}>
        <main style={{ maxWidth: 480, margin: "15vh auto", padding: 24, textAlign: "center" }}>
          <h1 style={{ fontSize: 20 }}>PAS-SIAGA Pangan belum bisa dibuka</h1>
          <p style={{ color: "#555", fontSize: 14 }}>
            Coba muat ulang halaman. Bila masih terjadi, hubungi Administrator{error.digest ? ` dengan menyebut kode ${error.digest}` : ""}.
          </p>
          <button type="button" onClick={reset} style={{ padding: "10px 18px", borderRadius: 10, border: 0, background: "#1B4332", color: "#fff", cursor: "pointer" }}>
            Coba lagi
          </button>
        </main>
      </body>
    </html>
  );
}
