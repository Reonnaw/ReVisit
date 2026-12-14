"use client";

import { useRouter } from "next/navigation";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { addThesis } from "../actions";

type Person = { id: string; nama: string; nimNidn: string };
type Values = { judul: string; mahasiswaId: string; dosenId: string };
type FormState = { error?: string; done?: boolean; values?: Values };

const selectClass =
  "h-11 w-full rounded-lg border border-input bg-card px-3 text-base focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none";

export function ThesisForm({ mahasiswa, dosen }: { mahasiswa: Person[]; dosen: Person[] }) {
  const router = useRouter();

  async function submit(_state: FormState, formData: FormData): Promise<FormState> {
    const get = (name: string) => String(formData.get(name) ?? "");
    const values = { judul: get("judul"), mahasiswaId: get("mahasiswaId"), dosenId: get("dosenId") };
    const result = await addThesis(values);
    if (!result.ok) return { error: result.error, values };
    router.refresh();
    return { done: true };
  }
  const [state, action, pending] = useActionState(submit, {});

  if (mahasiswa.length === 0 || dosen.length === 0) {
    return (
      <div className="rounded-xl border bg-card p-5 text-sm shadow-sm">
        <h2 className="font-draft text-lg font-semibold">Daftarkan skripsi</h2>
        <p className="mt-2 text-muted-foreground">
          {mahasiswa.length === 0
            ? "Semua mahasiswa sudah punya skripsi. Tambah akun mahasiswa di halaman Pengguna."
            : "Belum ada akun dosen. Tambah akun dosen di halaman Pengguna."}
        </p>
      </div>
    );
  }

  return (
    <form action={action} className="grid gap-4 rounded-xl border bg-card p-5 shadow-sm">
      <h2 className="font-draft text-lg font-semibold">Daftarkan skripsi</h2>
      <div className="grid gap-2">
        <Label htmlFor="judul">Judul</Label>
        <Textarea id="judul" name="judul" required minLength={10} maxLength={300} defaultValue={state.values?.judul} />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="mahasiswaId">Mahasiswa</Label>
        <select id="mahasiswaId" name="mahasiswaId" required defaultValue={state.values?.mahasiswaId ?? ""} className={selectClass}>
          <option value="" disabled>
            Pilih mahasiswa
          </option>
          {mahasiswa.map(({ id, nama, nimNidn }) => (
            <option key={id} value={id}>
              {nama} ({nimNidn})
            </option>
          ))}
        </select>
        <p className="text-sm text-muted-foreground">Hanya mahasiswa yang belum punya skripsi.</p>
      </div>
      <div className="grid gap-2">
        <Label htmlFor="dosenId">Dosen pembimbing</Label>
        <select id="dosenId" name="dosenId" required defaultValue={state.values?.dosenId ?? ""} className={selectClass}>
          <option value="" disabled>
            Pilih dosen
          </option>
          {dosen.map(({ id, nama }) => (
            <option key={id} value={id}>
              {nama}
            </option>
          ))}
        </select>
      </div>
      {state.error && (
        <p role="alert" className="text-sm font-medium text-destructive">
          {state.error}
        </p>
      )}
      {state.done && (
        <p role="status" className="text-sm font-medium">
          Skripsi didaftarkan. Mahasiswa sudah bisa mengirim draf.
        </p>
      )}
      <Button type="submit" disabled={pending} className="justify-self-start">
        {pending ? "Menyimpan..." : "Daftarkan skripsi"}
      </Button>
    </form>
  );
}
