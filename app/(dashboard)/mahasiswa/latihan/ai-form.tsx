"use client";

import { useRouter } from "next/navigation";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { generateQuestions } from "./actions";

export function AiQuestionForm({ babs }: { babs: number[] }) {
  const router = useRouter();

  async function submit(_message: string, formData: FormData) {
    const bab = Number(formData.get("bab"));
    const result = await generateQuestions(bab);
    if (!result.ok) return result.error;
    router.refresh();
    return result.count > 0
      ? `${result.count} pertanyaan baru untuk Bab ${bab} masuk ke kotak 1.`
      : `Pertanyaan untuk Bab ${bab} sama dengan yang sudah ada. Coba sekali lagi.`;
  }
  const [message, action, pending] = useActionState(submit, "");

  if (babs.length === 0) {
    return <p className="text-sm text-muted-foreground">Kirim draf dengan judul BAB terlebih dahulu.</p>;
  }

  return (
    <form action={action} className="flex flex-wrap items-end gap-3">
      <div className="grid gap-2">
        <Label htmlFor="bab-ai">Bab</Label>
        <select
          id="bab-ai"
          name="bab"
          className="h-10 rounded-lg border border-input bg-card px-3 text-base focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          {babs.map((bab) => (
            <option key={bab} value={bab}>
              Bab {bab}
            </option>
          ))}
        </select>
      </div>
      <Button type="submit" variant="outline" disabled={pending}>
        {pending ? "Groq sedang membaca bab..." : "Buat 5 pertanyaan penguji"}
      </Button>
      {message && (
        <p role="status" className="w-full text-sm">
          {message}
        </p>
      )}
    </form>
  );
}
