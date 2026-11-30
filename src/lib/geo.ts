// Pembaca dan penulis titik koordinat. Murni (tanpa impor) supaya bisa diuji langsung.

export type Titik = { lat: number; lng: number };

/** Batas wilayah Indonesia (dengan sedikit kelonggaran). */
export const BATAS_INDONESIA = { latMin: -11.2, latMaks: 6.3, lngMin: 94.7, lngMaks: 141.2 };

export function diIndonesia(t: Titik): boolean {
  return t.lat >= BATAS_INDONESIA.latMin && t.lat <= BATAS_INDONESIA.latMaks && t.lng >= BATAS_INDONESIA.lngMin && t.lng <= BATAS_INDONESIA.lngMaks;
}

/** Enam angka di belakang koma: ketelitian sekitar 10 cm. */
export function bulatkan(t: Titik): Titik {
  return { lat: Math.round(t.lat * 1e6) / 1e6, lng: Math.round(t.lng * 1e6) / 1e6 };
}

export function tulisTitik(t: Titik): string {
  const b = bulatkan(t);
  return `${b.lat.toFixed(6)}, ${b.lng.toFixed(6)}`;
}

function dariDms(teks: string): Titik | null {
  // Contoh: 6°17'58.2"S 106°35'45.6"E  atau  6°17'58" LS 106°35'45" BT
  const pola = /(\d{1,3})\s*[°º:\s]\s*(\d{1,2})?\s*['′:\s]?\s*(\d{1,2}(?:[.,]\d+)?)?\s*["″]?\s*(N|S|E|W|LU|LS|BT|BB|U|T|B)\b/gi;
  const hasil: { nilai: number; arah: string }[] = [];
  let m: RegExpExecArray | null;
  while ((m = pola.exec(teks)) !== null) {
    const d = Number(m[1]);
    const mnt = Number(m[2] ?? 0);
    const dtk = Number(String(m[3] ?? "0").replace(",", "."));
    hasil.push({ nilai: d + mnt / 60 + dtk / 3600, arah: m[4].toUpperCase() });
  }
  if (hasil.length !== 2) return null;
  let lat: number | null = null;
  let lng: number | null = null;
  for (const h of hasil) {
    if (["N", "S", "LU", "LS", "U"].includes(h.arah)) lat = ["S", "LS"].includes(h.arah) ? -h.nilai : h.nilai;
    else lng = ["W", "BB", "B"].includes(h.arah) ? -h.nilai : h.nilai;
  }
  return lat === null || lng === null ? null : { lat, lng };
}

/**
 * Membaca titik dari berbagai bentuk tempelan:
 * "-6.2995, 106.5960", "-6,2995 106,5960", tautan Google Maps (…/@-6.29,106.59,17z atau ?q=-6.29,106.59
 * atau !3d-6.29!4d106.59), dan derajat-menit-detik (6°17'58"S 106°35'45"E / LS BT).
 * Bila urutan terbalik (bujur dulu), ditukar otomatis.
 */
export function bacaTitikBebas(masukan: string | null | undefined): Titik | null {
  const t = (masukan ?? "").trim();
  if (!t) return null;

  const coba = (lat: number, lng: number): Titik | null => {
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
    if (diIndonesia({ lat, lng })) return bulatkan({ lat, lng });
    if (diIndonesia({ lat: lng, lng: lat })) return bulatkan({ lat: lng, lng: lat });
    return null;
  };

  const d34 = t.match(/!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/);
  if (d34) return coba(Number(d34[1]), Number(d34[2]));
  const at = t.match(/@(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)/);
  if (at) return coba(Number(at[1]), Number(at[2]));
  const q = t.match(/[?&](?:q|query|ll|destination)=(-?\d+(?:\.\d+)?)(?:,|%2C)\s*(-?\d+(?:\.\d+)?)/i);
  if (q) return coba(Number(q[1]), Number(q[2]));

  if (/[°º]|\b(LS|LU|BT|BB)\b|\d\s*[NSEW]\b/i.test(t)) {
    const dms = dariDms(t);
    if (dms) return coba(dms.lat, dms.lng);
  }

  const angka = t.match(/-?\d+(?:[.,]\d+)?/g);
  if (!angka || angka.length !== 2) return null;
  const [a, b] = angka.map((x) => Number(x.replace(",", ".")));
  return coba(a, b);
}

/** Jarak dua titik dalam meter (rumus haversine). */
export function jarakMeter(a: Titik, b: Titik): number {
  const R = 6371008.8;
  const rad = (x: number) => (x * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function tulisJarak(m: number): string {
  if (m < 1000) return `${Math.round(m)} m`;
  return `${(m / 1000).toLocaleString("id-ID", { maximumFractionDigits: m < 10000 ? 2 : 1 })} km`;
}

/** Tautan pembanding di Google Maps untuk memeriksa titik. */
export function tautanGoogleMaps(t: Titik): string {
  const b = bulatkan(t);
  return `https://www.google.com/maps/search/?api=1&query=${b.lat},${b.lng}`;
}
