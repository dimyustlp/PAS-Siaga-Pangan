"use client";

import * as React from "react";
import { useActionState } from "react";
import { Eye, EyeOff, LogIn } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { signIn, type LoginState } from "@/lib/actions/auth";

export function LoginForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState<LoginState, FormData>(signIn, {});
  // Email disimpan di state agar tidak terhapus saat kata sandi salah (React mengosongkan formulir setelah aksi).
  const [email, setEmail] = React.useState("");
  const [lihat, setLihat] = React.useState(false);
  const [capsLock, setCapsLock] = React.useState(false);
  const sandi = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    if (state.error) sandi.current?.focus();
  }, [state]);

  const cekCaps = (e: React.KeyboardEvent<HTMLInputElement>) => setCapsLock(e.getModifierState?.("CapsLock") ?? false);

  return (
    <form action={action} className="space-y-4" aria-busy={pending || undefined}>
      {next && <input type="hidden" name="next" value={next} />}
      <div className="space-y-2">
        <Label htmlFor="email">Email</Label>
        <Input
          id="email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          aria-invalid={state.error ? true : undefined}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="password">Kata sandi</Label>
        <div className="relative">
          <Input
            ref={sandi}
            id="password"
            name="password"
            type={lihat ? "text" : "password"}
            autoComplete="current-password"
            required
            className="pr-12"
            onKeyUp={cekCaps}
            onKeyDown={cekCaps}
            onBlur={() => setCapsLock(false)}
            aria-invalid={state.error ? true : undefined}
            aria-describedby={capsLock ? "caps-lock" : state.error ? "galat-masuk" : undefined}
          />
          <button
            type="button"
            onClick={() => setLihat((v) => !v)}
            aria-label={lihat ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
            aria-pressed={lihat}
            className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-lg text-muted-foreground hover:text-ink"
          >
            {lihat ? <EyeOff className="h-4 w-4" aria-hidden /> : <Eye className="h-4 w-4" aria-hidden />}
          </button>
        </div>
        {capsLock && <p id="caps-lock" className="text-xs font-medium text-[hsl(32_90%_30%)]">Caps Lock menyala.</p>}
      </div>
      {state.error && (
        <p id="galat-masuk" role="alert" className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-[hsl(0_70%_38%)]">
          {state.error}
        </p>
      )}
      <Button type="submit" size="lg" className="w-full" memuat={pending}>
        {!pending && <LogIn className="h-4 w-4" aria-hidden />}
        {pending ? "Memeriksa…" : "Masuk"}
      </Button>
    </form>
  );
}
