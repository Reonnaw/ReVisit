"use client";

import { useRouter } from "next/navigation";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import type { ThesisStatus } from "@/lib/generated/prisma/enums";
import { THESIS_STATUS_LABEL } from "@/lib/labels";
import { changeStatus } from "./actions";

const STATUSES = Object.keys(THESIS_STATUS_LABEL) as ThesisStatus[];

export function StatusForm({ thesisId, status }: { thesisId: string; status: ThesisStatus }) {
  const router = useRouter();

  async function submit(_message: string, formData: FormData) {
    const next = formData.get("status") as ThesisStatus;
    const result = await changeStatus({ thesisId, status: next });
    if (!result.ok) return result.error;
    router.refresh();
    return next === "BIMBINGAN" ? "Status disimpan." : "Status disimpan. Kartu latihan sempro mahasiswa sudah disiapkan.";
  }
  const [message, action, pending] = useActionState(submit, "");

  return (
    <form action={action} className="flex flex-wrap items-end gap-3">
      <div className="grid gap-2">
        <Label htmlFor="status">Status skripsi</Label>
        <select
          id="status"
          name="status"
          defaultValue={status}
          className="h-10 rounded-lg border border-input bg-card px-3 text-base focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          {STATUSES.map((value) => (
            <option key={value} value={value}>
              {THESIS_STATUS_LABEL[value]}
            </option>
          ))}
        </select>
      </div>
      <Button type="submit" disabled={pending}>
        {pending ? "Menyimpan..." : "Simpan status"}
      </Button>
      {message && (
        <p role="status" className="w-full text-sm">
          {message}
        </p>
      )}
    </form>
  );
}
