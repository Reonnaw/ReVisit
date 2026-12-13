"use client";

import { useRouter } from "next/navigation";
import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { reviewItem } from "./actions";

export function ReviewForm({ itemId }: { itemId: string }) {
  const router = useRouter();
  const [returning, setReturning] = useState(false);

  async function submit(_error: string, formData: FormData) {
    const keputusan = formData.get("keputusan") === "DITOLAK" ? "DITOLAK" : "DITERIMA";
    const result = await reviewItem({ itemId, keputusan, catatan: String(formData.get("catatan") ?? "") });
    if (!result.ok) return result.error;
    router.refresh();
    return "";
  }
  const [error, action, pending] = useActionState(submit, "");

  return (
    <form action={action} className="mt-4 grid gap-3">
      {returning && (
        <div className="grid gap-2">
          <Label htmlFor={`catatan-${itemId}`}>Apa yang masih perlu diperbaiki?</Label>
          <Textarea id={`catatan-${itemId}`} name="catatan" required maxLength={1000} autoFocus />
        </div>
      )}
      {error && (
        <p role="alert" className="text-sm font-medium text-destructive">
          {error}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        {returning ? (
          <>
            <Button type="submit" name="keputusan" value="DITOLAK" disabled={pending}>
              {pending ? "Menyimpan..." : "Kembalikan ke mahasiswa"}
            </Button>
            <Button type="button" variant="ghost" onClick={() => setReturning(false)}>
              Batal
            </Button>
          </>
        ) : (
          <>
            <Button type="submit" name="keputusan" value="DITERIMA" disabled={pending}>
              {pending ? "Menyimpan..." : "Terima perbaikan"}
            </Button>
            <Button type="button" variant="outline" onClick={() => setReturning(true)}>
              Belum sesuai
            </Button>
          </>
        )}
      </div>
    </form>
  );
}
