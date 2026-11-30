import { test } from "node:test";
import assert from "node:assert/strict";
import { bacaTitikBebas, jarakMeter, tulisTitik } from "../src/lib/geo.ts";

test("koordinat desimal biasa dan koma desimal", () => {
  assert.deepEqual(bacaTitikBebas("-6.2995, 106.5960"), { lat: -6.2995, lng: 106.596 });
  assert.deepEqual(bacaTitikBebas("-6,2995 106,5960"), { lat: -6.2995, lng: 106.596 });
});

test("urutan terbalik ditukar", () => {
  assert.deepEqual(bacaTitikBebas("106.5960, -6.2995"), { lat: -6.2995, lng: 106.596 });
});

test("tautan Google Maps", () => {
  assert.deepEqual(bacaTitikBebas("https://www.google.com/maps/@-6.2995123,106.5960456,17z"), { lat: -6.299512, lng: 106.596046 });
  assert.deepEqual(bacaTitikBebas("https://www.google.com/maps/place/X/data=!3m1!4b1!4m6!3m5!1s0x0:0x0!8m2!3d-6.3!4d106.6"), { lat: -6.3, lng: 106.6 });
  assert.deepEqual(bacaTitikBebas("https://maps.google.com/?q=-6.3,106.6"), { lat: -6.3, lng: 106.6 });
});

test("derajat menit detik", () => {
  const t = bacaTitikBebas(`6°17'58.2"S 106°35'45.6"E`);
  assert.ok(t && Math.abs(t.lat + 6.2995) < 1e-4 && Math.abs(t.lng - 106.596) < 1e-4);
  const u = bacaTitikBebas(`6°17'58" LS 106°35'45" BT`);
  assert.ok(u && u.lat < 0 && u.lng > 106);
});

test("di luar Indonesia ditolak", () => {
  assert.equal(bacaTitikBebas("40.7, -74.0"), null);
  assert.equal(bacaTitikBebas("abc"), null);
  assert.equal(bacaTitikBebas(""), null);
});

test("jarak dan penulisan", () => {
  const d = jarakMeter({ lat: -6.2, lng: 106.8 }, { lat: -6.21, lng: 106.8 });
  assert.ok(d > 1100 && d < 1120);
  assert.equal(tulisTitik({ lat: -6.2, lng: 106.8 }), "-6.200000, 106.800000");
});
