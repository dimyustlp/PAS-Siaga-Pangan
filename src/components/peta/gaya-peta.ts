import type { StyleSpecification } from "maplibre-gl";

/** Peta jalan (vektor CARTO Voyager). */
export const GAYA_JALAN = "https://basemaps.cartocdn.com/gl/voyager-gl-style/style.json";

/** Huruf untuk label di gaya raster (dipakai nama UPT dan lokasi). */
const GLYPHS = "https://tiles.basemaps.cartocdn.com/fonts/{fontstack}/{range}.pbf";

const CARTO = (lapis: string) => ["a", "b", "c", "d"].map((s) => `https://${s}.basemaps.cartocdn.com/rastertiles/${lapis}/{z}/{x}/{y}@2x.png`);

/** Peta jalan raster, cadangan bila gaya vektor gagal dimuat. */
export const GAYA_CADANGAN: StyleSpecification = {
  version: 8,
  glyphs: GLYPHS,
  sources: { dasar: { type: "raster", tiles: CARTO("voyager"), tileSize: 256, attribution: "© OpenStreetMap · © CARTO" } },
  layers: [{ id: "dasar", type: "raster", source: "dasar" }],
};

/** Citra satelit (Esri World Imagery) dengan label jalan dan tempat di atasnya. */
export const GAYA_SATELIT: StyleSpecification = {
  version: 8,
  glyphs: GLYPHS,
  sources: {
    citra: {
      type: "raster",
      tiles: ["https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"],
      tileSize: 256,
      maxzoom: 19,
      attribution: "Citra © Esri, Maxar, Earthstar Geographics",
    },
    label: { type: "raster", tiles: CARTO("voyager_only_labels"), tileSize: 256, attribution: "© OpenStreetMap · © CARTO" },
  },
  layers: [
    { id: "citra", type: "raster", source: "citra" },
    { id: "label", type: "raster", source: "label", paint: { "raster-opacity": 0.9 } },
  ],
};

/** Peta medan/topografi (OpenTopoMap): kontur, sungai, dan bentang alam. */
export const GAYA_MEDAN: StyleSpecification = {
  version: 8,
  glyphs: GLYPHS,
  sources: {
    medan: {
      type: "raster",
      tiles: ["a", "b", "c"].map((s) => `https://${s}.tile.opentopomap.org/{z}/{x}/{y}.png`),
      tileSize: 256,
      maxzoom: 17,
      attribution: "© OpenStreetMap · SRTM · © OpenTopoMap (CC-BY-SA)",
    },
  },
  layers: [{ id: "medan", type: "raster", source: "medan" }],
};

export type JenisPeta = "jalan" | "satelit" | "medan";

export const LABEL_PETA: Record<JenisPeta, string> = { jalan: "Peta", satelit: "Satelit", medan: "Medan" };

export function gayaUntuk(j: JenisPeta): string | StyleSpecification {
  return j === "satelit" ? GAYA_SATELIT : j === "medan" ? GAYA_MEDAN : GAYA_JALAN;
}
