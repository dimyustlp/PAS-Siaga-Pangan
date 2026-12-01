/** Ringkas user-agent menjadi "Peramban · Sistem", mis. "Chrome · Android". */
export function ringkasPerangkat(ua: string | null | undefined): string {
  const s = ua ?? "";
  if (!s) return "Tidak diketahui";
  const peramban = /Edg\//.test(s)
    ? "Edge"
    : /OPR\/|Opera/.test(s)
      ? "Opera"
      : /SamsungBrowser/.test(s)
        ? "Samsung Internet"
        : /Firefox\//.test(s)
          ? "Firefox"
          : /Chrome\//.test(s)
            ? "Chrome"
            : /Safari\//.test(s)
              ? "Safari"
              : "Peramban lain";
  const sistem = /Android/.test(s)
    ? "Android"
    : /iPhone|iPad|iPod/.test(s)
      ? "iPhone/iPad"
      : /Windows/.test(s)
        ? "Windows"
        : /Mac OS X|Macintosh/.test(s)
          ? "Mac"
          : /Linux/.test(s)
            ? "Linux"
            : "Sistem lain";
  const jenis = /Mobile|Android|iPhone/.test(s) ? "HP" : /iPad|Tablet/.test(s) ? "Tablet" : "Komputer";
  return `${peramban} · ${sistem} (${jenis})`;
}
