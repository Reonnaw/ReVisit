"use client";

import { useRouter } from "next/navigation";
import { useActionState } from "react";
import { proposeSession } from "@/app/(dashboard)/jadwal-actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type Values = { tanggal: string; slotMulai: string; slotSelesai: string };
type FormState = { error?: string; done?: boolean; values?: Values };

export function RequestForm({ today }: { today: string }) {
  const router = useRouter();

  async function submit(_state: FormState, formData: FormData): Promise<FormState> {
    const get = (name: string) => String(formData.get(name) ?? "");
    const values = { tanggal: get("tanggal"), slotMulai: get("slotMulai"), slotSelesai: get("slotSelesai") };
    const result = await proposeSession(values);
    if (!result.ok) return { error: result.error, values };
    router.refresh();
    return { done: true };
  }
  const [state, action, pending] = useActionState(submit, {});

  return (
    <form action={action} className="grid gap-4 rounded-xl border bg-card p-5 shadow-sm">
      <h2 className="font-draft text-lg font-semibold">Ajukan jadwal</h2>
      <div className="grid gap-2">
        <Label htmlFor="tanggal">Tanggal</Label>
        <Input id="tanggal" name="tanggal" type="date" required min={today} defaultValue={state.values?.tanggal} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="grid gap-2">
          <Label htmlFor="slotMulai">Mulai</Label>
          <Input id="slotMulai" name="slotMulai" type="time" required defaultValue={state.values?.slotMulai ?? "09:00"} />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="slotSelesai">Selesai</Label>
          <Input id="slotSelesai" name="slotSelesai" type="time" required defaultValue={state.values?.slotSelesai ?? "10:00"} />
        </div>
      </div>
      {state.error && (
        <p role="alert" className="text-sm font-medium text-destructive">
          {state.error}
        </p>
      )}
      {state.done && (
        <p role="status" className="text-sm font-medium">
          Jadwal diajukan. Pembimbing akan menyetujui atau menolaknya.
        </p>
      )}
      <Button type="submit" disabled={pending} className="justify-self-start">
        {pending ? "Mengirim..." : "Ajukan ke pembimbing"}
      </Button>
    </form>
  );
}
