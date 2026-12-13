"use client";

import { useRouter } from "next/navigation";
import { useActionState, useState } from "react";
import { changeSession } from "@/app/(dashboard)/jadwal-actions";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { SessionAction } from "@/lib/services/session";

const LABEL: Record<SessionAction, string> = {
  setujui: "Setujui",
  tolak: "Tolak",
  batalkan: "Batalkan",
  selesai: "Tandai selesai",
};

/** Tombol aksi jadwal. "Tandai selesai" membuka isian ringkasan lebih dulu. */
export function SessionActions({ sessionId, actions }: { sessionId: string; actions: SessionAction[] }) {
  const router = useRouter();
  const [writingSummary, setWritingSummary] = useState(false);

  async function submit(_error: string, formData: FormData) {
    const aksi = formData.get("aksi") as SessionAction;
    const result = await changeSession({ sessionId, aksi, ringkasan: String(formData.get("ringkasan") ?? "") });
    if (!result.ok) return result.error;
    setWritingSummary(false);
    router.refresh();
    return "";
  }
  const [error, action, pending] = useActionState(submit, "");

  if (actions.length === 0) return null;

  return (
    <form action={action} className="grid gap-3">
      {writingSummary ? (
        <>
          <div className="grid gap-2">
            <Label htmlFor={`ringkasan-${sessionId}`}>Ringkasan hasil bimbingan</Label>
            <Textarea
              id={`ringkasan-${sessionId}`}
              name="ringkasan"
              required
              maxLength={2000}
              autoFocus
              placeholder="Yang dibahas dan yang harus dikerjakan mahasiswa sebelum bimbingan berikutnya"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="submit" name="aksi" value="selesai" disabled={pending}>
              {pending ? "Menyimpan..." : "Simpan ringkasan"}
            </Button>
            <Button type="button" variant="ghost" onClick={() => setWritingSummary(false)}>
              Batal
            </Button>
          </div>
        </>
      ) : (
        <div className="flex flex-wrap gap-2">
          {actions.map((aksi) =>
            aksi === "selesai" ? (
              <Button key={aksi} type="button" onClick={() => setWritingSummary(true)}>
                {LABEL[aksi]}
              </Button>
            ) : (
              <Button
                key={aksi}
                type="submit"
                name="aksi"
                value={aksi}
                variant={aksi === "setujui" ? "default" : "outline"}
                disabled={pending}
              >
                {LABEL[aksi]}
              </Button>
            ),
          )}
        </div>
      )}
      {error && (
        <p role="alert" className="text-sm font-medium text-destructive">
          {error}
        </p>
      )}
    </form>
  );
}
