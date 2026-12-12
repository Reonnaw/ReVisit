"use client";

import { useRouter } from "next/navigation";
import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { DOCX_MIME, MAX_DOCX_BYTES, rejectReasonForFileName } from "@/lib/docx/limits";
import { importDraft, requestUploadUrl } from "./actions";

export function ImportForm({ thesisId }: { thesisId: string }) {
  const router = useRouter();
  const [step, setStep] = useState("");

  async function submit(_error: string, formData: FormData): Promise<string> {
    const file = formData.get("file");
    if (!(file instanceof File) || file.size === 0) return "Pilih file .docx terlebih dahulu.";
    const reason = rejectReasonForFileName(file.name);
    if (reason) return reason;
    if (file.size > MAX_DOCX_BYTES) return "Ukuran file melebihi 10 MB.";

    setStep("Mengunggah file...");
    const target = await requestUploadUrl(thesisId);
    if (!target.ok) return target.error;

    // File dikirim langsung ke Storage karena server di Vercel menolak request di atas 4,5 MB.
    const upload = await fetch(target.url, {
      method: "PUT",
      headers: { "Content-Type": DOCX_MIME },
      body: file,
    }).catch(() => null);
    if (!upload?.ok) return "Gagal mengunggah file. Periksa koneksi lalu coba lagi.";

    setStep("Membaca paragraf...");
    const result = await importDraft({
      thesisId,
      uploadKey: target.key,
      catatan: String(formData.get("catatan") ?? ""),
    });
    if (!result.ok) return result.error;

    router.push(`/skripsi/${thesisId}/versi/${result.nomor}`);
    return "";
  }

  const [error, action, pending] = useActionState(submit, "");

  return (
    <form action={action} className="grid gap-5 rounded-xl border bg-card p-5 shadow-sm">
      <div className="grid gap-2">
        <Label htmlFor="file">File draf (.docx, maksimal 10 MB)</Label>
        <Input id="file" name="file" type="file" accept={`.docx,${DOCX_MIME}`} required className="h-auto py-2" />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="catatan">Catatan untuk dosen (opsional)</Label>
        <Textarea id="catatan" name="catatan" maxLength={1000} placeholder="Bagian yang sudah diperbaiki di versi ini" />
      </div>
      {error && (
        <p role="alert" className="text-sm font-medium text-destructive">
          {error}
        </p>
      )}
      <Button type="submit" disabled={pending} className="justify-self-start">
        {pending ? step : "Impor sebagai versi baru"}
      </Button>
    </form>
  );
}
