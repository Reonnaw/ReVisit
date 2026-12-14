"use client";

import { useRouter } from "next/navigation";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { addQuestion, removeQuestion } from "./actions";

type FormState = { error?: string; done?: boolean; values?: { bab: string; pertanyaan: string } };

export function QuestionForm() {
  const router = useRouter();

  async function submit(_state: FormState, formData: FormData): Promise<FormState> {
    const values = { bab: String(formData.get("bab") ?? ""), pertanyaan: String(formData.get("pertanyaan") ?? "") };
    const result = await addQuestion(values);
    if (!result.ok) return { error: result.error, values };
    router.refresh();
    // Bab tetap terpilih supaya beberapa pertanyaan untuk bab yang sama bisa ditambah berturut-turut.
    return { done: true, values: { bab: values.bab, pertanyaan: "" } };
  }
  const [state, action, pending] = useActionState(submit, {});

  return (
    <form action={action} className="grid gap-4 rounded-xl border bg-card p-5 shadow-sm">
      <h2 className="font-draft text-lg font-semibold">Tambah pertanyaan</h2>
      <div className="grid gap-2">
        <Label htmlFor="bab">Bab</Label>
        <select
          id="bab"
          name="bab"
          defaultValue={state.values?.bab ?? "1"}
          className="h-11 rounded-lg border border-input bg-card px-3 text-base focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          {Array.from({ length: 10 }, (_, i) => i + 1).map((bab) => (
            <option key={bab} value={bab}>
              Bab {bab}
            </option>
          ))}
        </select>
      </div>
      <div className="grid gap-2">
        <Label htmlFor="pertanyaan">Pertanyaan</Label>
        <Textarea
          id="pertanyaan"
          name="pertanyaan"
          required
          minLength={10}
          maxLength={500}
          defaultValue={state.values?.pertanyaan}
          placeholder="Contoh: Mengapa Anda memilih teknik sampling ini?"
        />
      </div>
      {state.error && (
        <p role="alert" className="text-sm font-medium text-destructive">
          {state.error}
        </p>
      )}
      {state.done && (
        <p role="status" className="text-sm font-medium">
          Pertanyaan ditambahkan.
        </p>
      )}
      <Button type="submit" disabled={pending} className="justify-self-start">
        {pending ? "Menyimpan..." : "Tambah ke bank"}
      </Button>
    </form>
  );
}

export function DeleteQuestionButton({ id }: { id: string }) {
  const router = useRouter();

  async function submit() {
    const result = await removeQuestion(id);
    if (!result.ok) return result.error;
    router.refresh();
    return "";
  }
  const [error, action, pending] = useActionState(submit, "");

  return (
    <form action={action} className="shrink-0 text-right">
      <Button type="submit" variant="ghost" disabled={pending}>
        {pending ? "Menghapus..." : "Hapus"}
      </Button>
      {error && (
        <p role="alert" className="text-sm font-medium text-destructive">
          {error}
        </p>
      )}
    </form>
  );
}
