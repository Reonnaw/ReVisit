"use client";

import { X } from "lucide-react";
import { useId, useLayoutEffect, useRef, useState, useTransition } from "react";
import { mulaiTebak } from "@/app/(dashboard)/mahasiswa/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { hurufTerlihat, type Ronde, tebakanBetul } from "@/lib/koma/tebak";
import { babLabel } from "@/lib/labels";
import { KomaRebahan } from "./koma-art";

/** Tebak kata yang diduduki Koma di paragraf skripsi sendiri. Tanpa skor dan tanpa waktu. */
export function KomaTebak() {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [rondes, setRondes] = useState<Ronde[]>([]);
  const [index, setIndex] = useState(0);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const ronde = rondes[index];

  // Next.js menyimpan halaman ini di memori saat pindah; dialognya jangan ikut terbuka lagi saat kembali.
  useLayoutEffect(() => {
    const element = dialog.current;
    return () => element?.close();
  }, []);

  function mulai() {
    setError("");
    startTransition(async () => {
      const result = await mulaiTebak();
      if (!result.ok) return setError(result.error);
      setRondes(result.rondes);
      setIndex(0);
      dialog.current?.showModal();
    });
  }

  return (
    <>
      <Button type="button" variant="outline" size="sm" onClick={mulai} disabled={pending}>
        {pending ? "Koma cari tempat..." : "Main tebak kata"}
      </Button>
      {error && (
        <p role="alert" className="w-full text-sm font-medium text-destructive">
          {error}
        </p>
      )}
      <dialog
        ref={dialog}
        aria-labelledby={titleId}
        onClose={() => setRondes([])}
        className="m-auto w-[min(42rem,calc(100vw-2rem))] sheet p-5 text-left text-foreground backdrop:bg-black/50 sm:p-8"
      >
        <div className="flex items-start justify-between gap-4">
          <h2 id={titleId} className="font-draft text-2xl font-semibold">
            Koma duduk di kata apa?
          </h2>
          <Button type="button" variant="ghost" size="icon" aria-label="Tutup" onClick={() => dialog.current?.close()}>
            <X aria-hidden />
          </Button>
        </div>
        {ronde && (
          <RondeTebak
            key={`${ronde.id}-${index}`}
            ronde={ronde}
            terakhir={index === rondes.length - 1}
            onNext={() => setIndex(index + 1)}
            onClose={() => dialog.current?.close()}
          />
        )}
      </dialog>
    </>
  );
}

function RondeTebak({
  ronde,
  terakhir,
  onNext,
  onClose,
}: {
  ronde: Ronde;
  terakhir: boolean;
  onNext: () => void;
  onClose: () => void;
}) {
  const fieldId = useId();
  const [meleset, setMeleset] = useState(0);
  const [betul, setBetul] = useState(false);
  const [menyerah, setMenyerah] = useState(false);
  const huruf = hurufTerlihat(ronde.jawaban, meleset);
  const terbuka = betul || menyerah || huruf === null;

  return (
    <>
      <p className="mt-1 text-sm text-muted-foreground">Dari {babLabel(ronde.bab)} skripsimu.</p>
      <p className="mt-4 font-draft text-lg leading-[3.25rem]">
        {ronde.sebelum}
        {terbuka ? (
          <mark className="rounded-sm bg-selected px-1 font-semibold text-foreground underline decoration-ink-red decoration-2 underline-offset-4">
            {ronde.jawaban}
          </mark>
        ) : (
          <span className="relative inline-block h-6 w-24 align-baseline">
            <span className="sr-only">(kata yang ditutupi Koma)</span>
            <KomaRebahan ekspresi="biasa" className="absolute bottom-0 left-0 h-12 w-24" />
          </span>
        )}
        {ronde.sesudah}
      </p>

      <p role="status" className="mt-4 min-h-6">
        {betul
          ? "Betul. Kamu hafal tulisanmu sendiri."
          : terbuka
            ? `Koma pindah. Katanya “${ronde.jawaban}”.`
            : huruf
              ? `Bukan itu. Koma bergeser sedikit, huruf depannya terlihat: “${huruf}”.`
              : ""}
      </p>

      {terbuka ? (
        <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
          <Button type="button" autoFocus onClick={terakhir ? onClose : onNext}>
            {terakhir ? "Selesai, kembali ke skripsi" : "Paragraf lain"}
          </Button>
          <KomaRebahan ekspresi={betul ? "senang" : "tidur"} className="h-16 w-auto" />
        </div>
      ) : (
        <form
          className="mt-3 grid gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            const form = event.currentTarget;
            if (tebakanBetul(String(new FormData(form).get("tebakan") ?? ""), ronde.jawaban)) return setBetul(true);
            setMeleset(meleset + 1);
            form.reset();
          }}
        >
          <Label htmlFor={fieldId}>Tebakanmu</Label>
          <div className="flex flex-wrap gap-2">
            <Input id={fieldId} name="tebakan" required autoFocus autoComplete="off" autoCapitalize="none" maxLength={100} className="h-10 max-w-60" />
            <Button type="submit">Tebak</Button>
            <Button type="button" variant="ghost" onClick={() => setMenyerah(true)}>
              Angkat Koma
            </Button>
          </div>
        </form>
      )}
    </>
  );
}
