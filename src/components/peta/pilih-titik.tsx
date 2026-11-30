"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import * as React from "react";
import maplibregl from "maplibre-gl";
import { ExternalLink, LocateFixed, MapPin, Search } from "lucide-react";
import { bacaTitikBebas, diIndonesia, jarakMeter, tautanGoogleMaps, tulisJarak, tulisTitik, type Titik } from "@/lib/geo";
import { GAYA_CADANGAN, LABEL_PETA, gayaUntuk, type JenisPeta } from "@/components/peta/gaya-peta";
import { cn } from "@/lib/utils";

type Hasil = { nama: string; titik: Titik };

/**
 * Pemilih titik koordinat: klik peta, geser penanda, pakai GPS perangkat, cari nama tempat,
 * atau tempel koordinat/tautan Google Maps. Nilai dikirim lewat input tersembunyi `name`
 * dengan format "lat, lng" (enam angka di belakang koma, ketelitian sekitar 10 cm).
 */
export function PilihTitik({
  name,
  defaultValue,
  pusat,
  namaPusat = "UPT",
  wajib = false,
}: {
  name: string;
  defaultValue?: string | null;
  /** Titik rujukan (biasanya UPT) untuk posisi awal peta dan hitung jarak. */
  pusat?: Titik | null;
  namaPusat?: string;
  wajib?: boolean;
}) {
  const wadah = React.useRef<HTMLDivElement>(null);
  const peta = React.useRef<maplibregl.Map | null>(null);
  const penanda = React.useRef<maplibregl.Marker | null>(null);
  const lingkaranGps = React.useRef<maplibregl.Marker | null>(null);

  const awal = bacaTitikBebas(defaultValue ?? "");
  const [titik, setTitik] = React.useState<Titik | null>(awal);
  const [teks, setTeks] = React.useState(awal ? tulisTitik(awal) : "");
  const [galatTeks, setGalatTeks] = React.useState<string | null>(null);
  const [jenis, setJenis] = React.useState<JenisPeta>("satelit");
  const [gps, setGps] = React.useState<{ status: "idle" | "cari" | "ok" | "gagal"; akurasi?: number; pesan?: string }>({ status: "idle" });
  const [kataCari, setKataCari] = React.useState("");
  const [hasilCari, setHasilCari] = React.useState<Hasil[] | null>(null);
  const [mencari, setMencari] = React.useState(false);

  const pasang = React.useCallback((t: Titik, terbang = true) => {
    setTitik(t);
    setTeks(tulisTitik(t));
    setGalatTeks(null);
    const m = peta.current;
    if (!m) return;
    if (!penanda.current) {
      penanda.current = new maplibregl.Marker({ draggable: true, color: "#B45309" }).setLngLat([t.lng, t.lat]).addTo(m);
      penanda.current.on("dragend", () => {
        const p = penanda.current!.getLngLat();
        const baru = { lat: p.lat, lng: p.lng };
        if (diIndonesia(baru)) {
          setTitik(baru);
          setTeks(tulisTitik(baru));
        }
      });
    } else penanda.current.setLngLat([t.lng, t.lat]);
    if (terbang) m.flyTo({ center: [t.lng, t.lat], zoom: Math.max(m.getZoom(), 16), duration: 900, essential: true });
  }, []);

  React.useEffect(() => {
    if (!wadah.current || peta.current) return;
    const mula = awal ?? pusat ?? null;
    const m = new maplibregl.Map({
      container: wadah.current,
      style: gayaUntuk("satelit"),
      center: mula ? [mula.lng, mula.lat] : [117.5, -2.5],
      zoom: awal ? 17 : pusat ? 15 : 3.6,
      attributionControl: { compact: true },
      dragRotate: false,
      pitchWithRotate: false,
    });
    m.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");
    m.addControl(new maplibregl.ScaleControl({ unit: "metric" }), "bottom-left");
    m.on("error", (e) => {
      if (/style|fetch|Failed/i.test(String(e?.error?.message ?? ""))) m.setStyle(GAYA_CADANGAN);
    });
    m.on("click", (e) => {
      const t = { lat: e.lngLat.lat, lng: e.lngLat.lng };
      if (diIndonesia(t)) pasang(t, false);
    });
    peta.current = m;
    // Peta bisa berada di dalam bagian yang dibuka-tutup; sesuaikan ukuran saat wadah berubah.
    const pengamat = new ResizeObserver(() => m.resize());
    pengamat.observe(wadah.current);
    m.once("load", () => {
      if (pusat) {
        const el = document.createElement("div");
        el.className = "h-3 w-3 rounded-full border-2 border-white bg-[hsl(153_43%_22%)] shadow";
        el.title = namaPusat;
        new maplibregl.Marker({ element: el }).setLngLat([pusat.lng, pusat.lat]).addTo(m);
      }
      if (awal) pasang(awal, false);
    });
    return () => {
      pengamat.disconnect();
      m.remove();
      peta.current = null;
      penanda.current = null;
    };
    // Peta hanya dibuat sekali.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function gantiJenis(j: JenisPeta) {
    setJenis(j);
    peta.current?.setStyle(gayaUntuk(j));
  }

  function terapkanTeks() {
    if (!teks.trim()) {
      setTitik(null);
      setGalatTeks(null);
      return;
    }
    const t = bacaTitikBebas(teks);
    if (!t) setGalatTeks("Titik tidak terbaca atau berada di luar Indonesia. Contoh: -6.2995, 106.5960");
    else pasang(t);
  }

  function pakaiGps() {
    if (!("geolocation" in navigator)) {
      setGps({ status: "gagal", pesan: "Perangkat ini tidak mendukung GPS." });
      return;
    }
    setGps({ status: "cari" });
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const t = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        if (!diIndonesia(t)) {
          setGps({ status: "gagal", pesan: "Posisi perangkat terbaca di luar Indonesia." });
          return;
        }
        pasang(t);
        setGps({ status: "ok", akurasi: pos.coords.accuracy });
        const m = peta.current;
        if (m) {
          lingkaranGps.current?.remove();
          const el = document.createElement("div");
          el.className = "peta-akurasi";
          lingkaranGps.current = new maplibregl.Marker({ element: el }).setLngLat([t.lng, t.lat]).addTo(m);
        }
      },
      (err) => setGps({ status: "gagal", pesan: err.code === 1 ? "Izin lokasi ditolak. Aktifkan izin lokasi untuk situs ini di peramban." : "Lokasi belum terbaca. Coba di tempat terbuka." }),
      { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 }
    );
  }

  async function cari() {
    const q = kataCari.trim();
    if (q.length < 3) return;
    setMencari(true);
    setHasilCari(null);
    try {
      const u = new URL("https://nominatim.openstreetmap.org/search");
      u.searchParams.set("q", q);
      u.searchParams.set("format", "jsonv2");
      u.searchParams.set("countrycodes", "id");
      u.searchParams.set("limit", "6");
      u.searchParams.set("accept-language", "id");
      const r = await fetch(u.toString(), { headers: { Accept: "application/json" } });
      const j = (await r.json()) as { display_name: string; lat: string; lon: string }[];
      setHasilCari(j.map((x) => ({ nama: x.display_name, titik: { lat: Number(x.lat), lng: Number(x.lon) } })).filter((x) => diIndonesia(x.titik)));
    } catch {
      setHasilCari([]);
    } finally {
      setMencari(false);
    }
  }

  const jarak = titik && pusat ? jarakMeter(pusat, titik) : null;

  return (
    <div className="space-y-2.5">
      <input type="hidden" name={name} value={titik ? tulisTitik(titik) : ""} required={wajib} />

      <div className="flex flex-wrap gap-2">
        <div className="relative min-w-[14rem] flex-1">
          <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <input
            value={teks}
            onChange={(e) => setTeks(e.target.value)}
            onBlur={terapkanTeks}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                terapkanTeks();
              }
            }}
            placeholder="Tempel koordinat atau tautan Google Maps"
            aria-label="Titik koordinat"
            inputMode="text"
            className="h-10 w-full rounded-xl border border-input bg-white pl-9 pr-3 font-mono text-sm"
          />
        </div>
        <button type="button" onClick={pakaiGps} className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-border bg-white px-3 text-sm font-medium hover:bg-accent">
          <LocateFixed className="h-4 w-4" aria-hidden />
          {gps.status === "cari" ? "Membaca GPS…" : "Lokasi saya (GPS)"}
        </button>
      </div>
      {galatTeks && <p className="text-xs text-[hsl(0_70%_42%)]">{galatTeks}</p>}
      {gps.status === "ok" && gps.akurasi != null && (
        <p className={cn("text-xs", gps.akurasi <= 20 ? "text-[hsl(152_70%_24%)]" : "text-[hsl(34_92%_30%)]")}>
          GPS terbaca dengan ketelitian ±{Math.round(gps.akurasi)} m.{gps.akurasi > 20 ? " Kurang teliti: tunggu beberapa saat di tempat terbuka lalu tekan lagi, atau geser penanda ke titik yang benar di citra satelit." : ""}
        </p>
      )}
      {gps.status === "gagal" && <p className="text-xs text-[hsl(0_70%_42%)]">{gps.pesan}</p>}

      <div className="relative h-72 overflow-hidden rounded-xl border border-border sm:h-80">
        <div ref={wadah} className="!absolute inset-0" role="region" aria-label="Peta untuk memilih titik. Klik peta atau geser penanda." />
        <div className="absolute left-2 top-2 flex overflow-hidden rounded-full border border-border bg-white/95 text-xs shadow">
          {(["satelit", "jalan", "medan"] as JenisPeta[]).map((j) => (
            <button key={j} type="button" onClick={() => gantiJenis(j)} aria-pressed={jenis === j} className={cn("px-3 py-1.5 font-medium", jenis === j ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground")}>
              {LABEL_PETA[j]}
            </button>
          ))}
        </div>
        {!titik && (
          <p className="pointer-events-none absolute inset-x-2 bottom-8 rounded-lg bg-black/60 px-3 py-1.5 text-center text-xs text-white">Klik peta tepat di lokasi, lalu geser penanda bila perlu.</p>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        <div className="relative min-w-[14rem] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <input
            value={kataCari}
            onChange={(e) => setKataCari(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                cari();
              }
            }}
            placeholder="Cari nama tempat, desa, atau jalan"
            aria-label="Cari tempat"
            className="h-9 w-full rounded-xl border border-input bg-white pl-9 pr-3 text-sm"
          />
        </div>
        <button type="button" onClick={cari} disabled={mencari} className="h-9 rounded-xl border border-border bg-white px-3 text-sm font-medium hover:bg-accent disabled:opacity-60">
          {mencari ? "Mencari…" : "Cari"}
        </button>
      </div>
      {hasilCari && (
        <ul className="max-h-40 divide-y overflow-y-auto rounded-xl border border-border bg-white text-sm">
          {hasilCari.length === 0 && <li className="px-3 py-2 text-muted-foreground">Tidak ditemukan. Coba kata lain, atau klik langsung di peta.</li>}
          {hasilCari.map((h, i) => (
            <li key={i}>
              <button type="button" onClick={() => { pasang(h.titik); setHasilCari(null); }} className="w-full px-3 py-2 text-left hover:bg-accent">{h.nama}</button>
            </li>
          ))}
        </ul>
      )}

      {titik && (
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
          <span>Titik terpilih: <b className="font-mono text-foreground">{tulisTitik(titik)}</b></span>
          {jarak != null && <span>· {tulisJarak(jarak)} dari {namaPusat}</span>}
          <a href={tautanGoogleMaps(titik)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-primary hover:underline">
            Periksa di Google Maps <ExternalLink className="h-3 w-3" aria-hidden />
          </a>
          <button type="button" onClick={() => { setTitik(null); setTeks(""); penanda.current?.remove(); penanda.current = null; }} className="text-[hsl(0_70%_42%)] hover:underline">Hapus titik</button>
        </p>
      )}
    </div>
  );
}
