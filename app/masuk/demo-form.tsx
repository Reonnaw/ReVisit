"use client";

import { useActionState } from "react";
import { DEMO_ACCOUNTS } from "@/lib/demo";
import { loginDemo, type LoginState } from "./actions";

async function submitDemo(_state: LoginState, formData: FormData) {
  const result = await loginDemo(formData);
  // Muat ulang penuh, alasannya sama dengan di login-form.tsx.
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination
  if (!result.error) window.location.assign("/beranda");
  return result;
}

/** Masuk sekali klik dengan akun contoh, untuk juri dan pengunjung yang ingin mencoba. */
export function DemoForm() {
  const [state, action, pending] = useActionState(submitDemo, {});

  return (
    <form action={action} aria-labelledby="demo-heading" className="mt-8">
      <h2 id="demo-heading" className="font-draft text-xl font-semibold">
        Hanya ingin mencoba?
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">Pilih satu peran, langsung masuk dengan akun contoh.</p>
      <div className="mt-3 ruled divide-y">
        {Object.entries(DEMO_ACCOUNTS).map(([key, { label, hint }]) => (
          <button
            key={key}
            type="submit"
            name="akun"
            value={key}
            disabled={pending}
            className="group flex w-full items-center justify-between gap-4 px-2 py-3 text-left outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50"
          >
            <span>
              <span className="block font-semibold">{label}</span>
              <span className="block text-sm text-muted-foreground">{hint}</span>
            </span>
            <span aria-hidden className="font-draft text-lg text-ink-red italic motion-safe:transition-transform group-hover:translate-x-1">
              masuk
            </span>
          </button>
        ))}
      </div>
      {state.error && (
        <p role="alert" className="mt-3 text-sm font-medium text-destructive">
          {state.error}
        </p>
      )}
    </form>
  );
}
