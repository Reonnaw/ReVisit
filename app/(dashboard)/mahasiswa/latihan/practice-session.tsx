"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import type { CardSource, PracticeResult } from "@/lib/generated/prisma/enums";
import { babLabel, CARD_SOURCE_LABEL } from "@/lib/labels";
import { BLANK } from "@/lib/practice/cloze";
import { plainText } from "@/lib/skripsi/format";
import { beginPractice, recordAnswer } from "./actions";

type Card = {
  id: string;
  sumber: CardSource;
  bab: number;
  depan: string;
  belakang: string;
  kotak: number;
  paragraph: { teks: string } | null;
};

const RESULTS: { hasil: PracticeResult; label: string; hint: string; variant: "outline" | "default" }[] = [
  { hasil: "BELUM", label: "Belum bisa", hint: "kembali ke kotak 1", variant: "outline" },
  { hasil: "RAGU", label: "Ragu", hint: "tetap di kotaknya", variant: "outline" },
  { hasil: "BISA", label: "Bisa", hint: "naik satu kotak", variant: "default" },
];

const BACK_LABEL: Record<CardSource, string> = {
  REVISI: "Paragrafmu sekarang",
  BANK: "Paragraf yang paling berkaitan",
  ISIAN: "Jawaban",
  AI: "Petunjuk jawaban",
};

function formatDuration(seconds: number) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

export function PracticeSession({ due }: { due: number }) {
  const router = useRouter();
  const [cards, setCards] = useState<Card[] | null>(null);
  const [index, setIndex] = useState(0);
  const [shownAt, setShownAt] = useState(0);
  const [answerSeconds, setAnswerSeconds] = useState<number | null>(null);
  const [now, setNow] = useState(0);
  const [tally, setTally] = useState<Record<PracticeResult, number>>({ BISA: 0, RAGU: 0, BELUM: 0 });
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  const card = cards?.[index];
  const revealed = answerSeconds !== null;

  // Waktu berjalan sampai jawaban dibuka, seperti waktu menjawab di depan penguji.
  useEffect(() => {
    if (!card || revealed) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [card, revealed]);

  function start() {
    setError("");
    startTransition(async () => {
      const result = await beginPractice();
      if (!result.ok) return setError(result.error);
      const startedAt = Date.now();
      setCards(result.cards);
      setIndex(0);
      setTally({ BISA: 0, RAGU: 0, BELUM: 0 });
      setAnswerSeconds(null);
      setShownAt(startedAt);
      setNow(startedAt);
    });
  }

  function answer(hasil: PracticeResult) {
    if (!card || answerSeconds === null) return;
    setError("");
    startTransition(async () => {
      const result = await recordAnswer({ cardId: card.id, hasil, durasiDetik: answerSeconds });
      if (!result.ok) return setError(result.error);
      const nextAt = Date.now();
      setTally((current) => ({ ...current, [hasil]: current[hasil] + 1 }));
      setIndex((current) => current + 1);
      setAnswerSeconds(null);
      setShownAt(nextAt);
      setNow(nextAt);
      if (index + 1 === cards?.length) router.refresh();
    });
  }

  if (!cards) {
    return (
      <div className="grid gap-3">
        <Button type="button" size="lg" onClick={start} disabled={pending} className="justify-self-start">
          {pending ? "Menyiapkan kartu..." : due > 0 ? `Mulai latihan (${due} kartu)` : "Mulai latihan"}
        </Button>
        {error && (
          <p role="alert" className="text-sm font-medium text-destructive">
            {error}
          </p>
        )}
      </div>
    );
  }

  if (!card) {
    return (
      <div role="status" className="grid gap-3 rounded-xl border bg-card p-5 shadow-sm">
        <h3 className="font-semibold">
          {cards.length === 0 ? "Tidak ada kartu yang perlu diulang sekarang." : `Latihan selesai: ${cards.length} kartu.`}
        </h3>
        {cards.length > 0 && (
          <p>
            Bisa {tally.BISA}, ragu {tally.RAGU}, belum bisa {tally.BELUM}. Kartu yang belum bisa siap diulang di latihan
            berikutnya.
          </p>
        )}
        {cards.length === 0 && (
          <p className="text-muted-foreground">Kartu di kotak 2 dan 3 akan muncul lagi sesuai jadwalnya.</p>
        )}
        <Button type="button" variant="outline" onClick={start} disabled={pending} className="justify-self-start">
          {pending ? "Menyiapkan kartu..." : "Latihan lagi"}
        </Button>
      </div>
    );
  }

  const elapsed = Math.max(0, Math.round(((revealed ? shownAt + answerSeconds * 1000 : now) - shownAt) / 1000));
  const blankParts = card.sumber === "ISIAN" ? card.depan.split(BLANK) : null;

  return (
    <section aria-label="Kartu latihan" className="rounded-xl border bg-card p-5 shadow-sm sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
        <p>
          Kartu {index + 1} dari {cards.length}, {CARD_SOURCE_LABEL[card.sumber]}, {babLabel(card.bab)}
        </p>
        <p className="tabular-nums" aria-label={`Waktu menjawab ${elapsed} detik`}>
          {formatDuration(elapsed)}
        </p>
      </div>

      <p className="mt-4 font-draft text-xl leading-relaxed text-balance">
        {blankParts
          ? blankParts.map((part, i) => (
              <span key={i}>
                {part}
                {i < blankParts.length - 1 && (
                  <span className="mx-1 inline-block min-w-16 border-b-2 border-foreground align-baseline">
                    <span className="sr-only">kosong</span>
                  </span>
                )}
              </span>
            ))
          : card.depan}
      </p>

      {!revealed ? (
        <div className="mt-6 grid gap-3">
          <p className="text-sm text-muted-foreground">
            Jawab dengan suara keras seperti di depan penguji, lalu buka jawabannya.
          </p>
          <Button
            type="button"
            autoFocus
            className="justify-self-start"
            onClick={() => setAnswerSeconds(Math.round((Date.now() - shownAt) / 1000))}
          >
            Tampilkan jawaban
          </Button>
        </div>
      ) : (
        <div className="mt-6 border-t pt-5">
          <h3 className="text-sm font-semibold text-muted-foreground">{BACK_LABEL[card.sumber]}</h3>
          {card.sumber === "ISIAN" ? (
            <>
              <p className="mt-1 text-xl font-semibold">{card.belakang}</p>
              {card.paragraph && <p className="mt-3 font-draft text-lg leading-relaxed">{plainText(card.paragraph.teks)}</p>}
            </>
          ) : (
            <p className="mt-1 font-draft text-lg leading-relaxed">{card.belakang}</p>
          )}

          <p className="mt-6 text-sm font-medium">Seberapa lancar jawabanmu tadi?</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {RESULTS.map(({ hasil, label, hint, variant }) => (
              <Button
                key={hasil}
                type="button"
                variant={variant}
                disabled={pending}
                onClick={() => answer(hasil)}
                className="h-auto flex-col items-start gap-0 py-2"
              >
                <span>{label}</span>
                <span className="text-xs font-normal opacity-80">{hint}</span>
              </Button>
            ))}
          </div>
        </div>
      )}

      {error && (
        <p role="alert" className="mt-3 text-sm font-medium text-destructive">
          {error}
        </p>
      )}
    </section>
  );
}
