"use client";

import * as React from "react";
import { Field, Select } from "@/components/ui/form";
import { PilihTitik } from "@/components/peta/pilih-titik";

type UptTitik = { kode: string; nama: string; grup: string; lat: number | null; lng: number | null; perkiraan: boolean };

/** Pilih UPT lalu tentukan titiknya di peta. Peta langsung menampilkan titik UPT yang sedang tersimpan. */
export function PilihTitikUpt({ daftar }: { daftar: UptTitik[] }) {
  const [kode, setKode] = React.useState("");
  const u = daftar.find((x) => x.kode === kode);
  const grup = [...new Set(daftar.map((x) => x.grup))];
  return (
    <div className="space-y-4">
      <Field label="UPT" htmlFor="t-upt" hint={u ? (u.perkiraan ? "Titik tersimpan masih perkiraan (dari pusat kota). Geser penanda ke gerbang atau tengah kompleks UPT pada citra satelit." : "Titik UPT ini sudah diverifikasi. Ubah hanya bila keliru.") : undefined}>
        <Select id="t-upt" name="kode" required value={kode} onChange={(e) => setKode(e.target.value)}>
          <option value="" disabled>Pilih UPT</option>
          {grup.map((g) => (
            <optgroup key={g} label={g}>
              {daftar.filter((x) => x.grup === g).map((x) => <option key={x.kode} value={x.kode}>{x.nama}{x.perkiraan ? "" : " (sudah diverifikasi)"}</option>)}
            </optgroup>
          ))}
        </Select>
      </Field>
      {u ? (
        <PilihTitik key={u.kode} name="titik" wajib defaultValue={u.lat != null && u.lng != null ? `${u.lat}, ${u.lng}` : ""} />
      ) : (
        <p className="rounded-xl border border-dashed border-border px-4 py-6 text-center text-sm text-muted-foreground">Pilih UPT dulu, lalu peta akan terbuka di lokasinya.</p>
      )}
    </div>
  );
}
