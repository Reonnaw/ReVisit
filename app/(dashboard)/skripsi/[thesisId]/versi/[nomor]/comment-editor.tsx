"use client";

import { useRouter } from "next/navigation";
import { useId, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { ActionResult } from "@/lib/action-result";
import { deleteComment, editComment } from "./actions";

/** Ubah atau hapus komentar dosen selama mahasiswa belum menanggapinya. */
export function CommentEditor({ itemId, komentar }: { itemId: string; komentar: string }) {
  const router = useRouter();
  const [mode, setMode] = useState<"tutup" | "ubah" | "hapus">("tutup");
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  // Kartu yang sama ada di panel samping dan di bawah paragraf, jadi id tidak boleh dari itemId saja.
  const fieldId = useId();

  function open(next: typeof mode) {
    setError("");
    setMode(next);
  }

  function run(task: () => Promise<ActionResult>) {
    startTransition(async () => {
      const result = await task();
      if (!result.ok) return setError(result.error);
      open("tutup");
      router.refresh();
    });
  }

  if (mode === "tutup") {
    return (
      <div className="mt-3 flex flex-wrap gap-2">
        <Button type="button" variant="outline" size="sm" onClick={() => open("ubah")}>
          Ubah
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={() => open("hapus")}>
          Hapus
        </Button>
      </div>
    );
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        const baru = String(new FormData(event.currentTarget).get("komentar") ?? "");
        run(() => (mode === "ubah" ? editComment({ itemId, komentar: baru }) : deleteComment(itemId)));
      }}
      className="mt-3 grid gap-2"
    >
      {mode === "ubah" ? (
        <>
          <Label htmlFor={fieldId}>Ubah komentar</Label>
          <Textarea id={fieldId} name="komentar" required maxLength={2000} defaultValue={komentar} autoFocus />
        </>
      ) : (
        <p className="text-sm font-medium">Hapus komentar ini? Mahasiswa tidak akan melihatnya lagi.</p>
      )}
      {error && (
        <p role="alert" className="text-sm font-medium text-destructive">
          {error}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" size="sm" variant={mode === "ubah" ? "default" : "destructive"} disabled={pending}>
          {pending ? "Memproses..." : mode === "ubah" ? "Simpan" : "Ya, hapus"}
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={() => open("tutup")}>
          Batal
        </Button>
      </div>
    </form>
  );
}
