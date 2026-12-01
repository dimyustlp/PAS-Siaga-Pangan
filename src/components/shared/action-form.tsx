"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/form";
import { konfirmasi } from "@/components/ui/konfirmasi";
import type { ActionResult } from "@/lib/actions/_shared";
import { buatMasukan, type Spec } from "@/lib/form";
import { cn } from "@/lib/utils";

type Props<T> = {
  action: (input: unknown) => Promise<ActionResult<T>>;
  /** Pemetaan isian ke masukan aksi (dapat dikirim dari Server Component). */
  fields?: Record<string, Spec>;
  /** Alternatif untuk Client Component: fungsi pengubah isian. */
  build?: (fd: FormData) => unknown;
  submit: string;
  children: React.ReactNode;
  className?: string;
  /** Pesan setelah berhasil. */
  success?: string;
  resetOnSuccess?: boolean;
  onSuccess?: (data: T) => void;
  variant?: "default" | "outline" | "destructive";
  /** Konfirmasi sebelum kirim, untuk tindakan yang tidak bisa dibatalkan. */
  confirm?: string;
  disabled?: boolean;
};

/** Formulir generik: kirim ke server action, tampilkan galat atau pesan sukses, lalu segarkan halaman. */
export function ActionForm<T>({
  action,
  fields,
  build,
  submit,
  children,
  className,
  success = "Tersimpan.",
  resetOnSuccess = true,
  onSuccess,
  variant = "default",
  confirm,
  disabled,
}: Props<T>) {
  const router = useRouter();
  const [pending, start] = React.useTransition();
  const [galat, setGalat] = React.useState<string | null>(null);
  const [ok, setOk] = React.useState(false);
  const kotakGalat = React.useRef<HTMLDivElement>(null);

  // Pesan berhasil hilang sendiri setelah beberapa detik agar tidak menumpuk.
  React.useEffect(() => {
    if (!ok) return;
    const t = window.setTimeout(() => setOk(false), 6000);
    return () => window.clearTimeout(t);
  }, [ok]);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    if (confirm && !(await konfirmasi(confirm))) return;
    const fd = new FormData(form);
    setGalat(null);
    setOk(false);
    start(async () => {
      const res = await action(build ? build(fd) : buatMasukan(fd, fields ?? {}));
      if (!res.ok) {
        setGalat(res.error);
        // Bawa perhatian ke pesan galat (penting di HP: pesan bisa di luar layar).
        window.setTimeout(() => {
          kotakGalat.current?.scrollIntoView({ block: "center", behavior: "smooth" });
          kotakGalat.current?.focus({ preventScroll: true });
        }, 30);
        return;
      }
      setOk(true);
      if (resetOnSuccess) form.reset();
      onSuccess?.(res.data);
      router.refresh();
    });
  }

  return (
    <form onSubmit={onSubmit} onInput={() => ok && setOk(false)} aria-busy={pending || undefined} className={cn("space-y-4", className)}>
      {children}
      <div ref={kotakGalat} tabIndex={-1} className="outline-none" aria-live="polite">
        {galat && <Alert tone="bahaya">{galat}</Alert>}
        {ok && !galat && <Alert tone="sukses">{success}</Alert>}
      </div>
      <Button type="submit" variant={variant} disabled={disabled} memuat={pending}>
        {pending ? "Memproses…" : submit}
      </Button>
    </form>
  );
}

/** Tombol tunggal untuk tindakan tanpa isian (mis. ajukan ulang). */
export function ActionButton<T>({
  action,
  input,
  label,
  confirm,
  variant = "outline",
  size = "sm",
}: {
  action: (input: unknown) => Promise<ActionResult<T>>;
  input: unknown;
  label: string;
  confirm?: string;
  variant?: "default" | "outline" | "destructive";
  size?: "default" | "sm";
}) {
  const router = useRouter();
  const [pending, start] = React.useTransition();
  const [galat, setGalat] = React.useState<string | null>(null);
  return (
    <div className="space-y-2">
      <Button
        type="button"
        variant={variant}
        size={size}
        memuat={pending}
        onClick={async () => {
          if (confirm && !(await konfirmasi(confirm))) return;
          setGalat(null);
          start(async () => {
            const res = await action(input);
            if (!res.ok) setGalat(res.error);
            else router.refresh();
          });
        }}
      >
        {pending ? "Memproses…" : label}
      </Button>
      <div aria-live="polite">{galat && <Alert tone="bahaya">{galat}</Alert>}</div>
    </div>
  );
}
