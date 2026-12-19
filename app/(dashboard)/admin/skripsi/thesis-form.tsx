"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { addThesis, editThesis } from "../actions";

type Person = { id: string; nama: string; nimNidn: string };
type Values = { judul: string; mahasiswaId: string; dosenId: string };
type FormState = { error?: string; done?: boolean; values?: Values };

const selectClass =
  "h-11 w-full rounded-lg border border-input bg-card px-3 text-base focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none";

/** Form pendaftaran skripsi; jika `thesis` diisi, menjadi form ubah judul dan pembimbing. */
export function ThesisForm({
  thesis,
  mahasiswa,
  dosen,
}: {
  thesis?: { id: string; judul: string; dosenId: string; mahasiswa: { nama: string } };
  mahasiswa: Person[];
  dosen: Person[];
}) {
  const router = useRouter();

  async function submit(_state: FormState, formData: FormData): Promise<FormState> {
    const get = (name: string) => String(formData.get(name) ?? "");
    const values = { judul: get("judul"), mahasiswaId: get("mahasiswaId"), dosenId: get("dosenId") };
    const result = thesis ? await editThesis({ ...values, id: thesis.id }) : await addThesis(values);
    if (!result.ok) return { error: result.error, values };
    router.refresh();
    return { done: true, values: thesis && values };
  }
  const [state, action, pending] = useActionState(submit, {});
  const shown = state.values ?? thesis;

  if (!thesis && (mahasiswa.length === 0 || dosen.length === 0)) {
    return (
      <div className="sheet p-5 text-sm">
        <h2 className="font-draft text-2xl font-semibold">Daftarkan skripsi</h2>
        <p className="mt-2 text-muted-foreground">
          {mahasiswa.length === 0
            ? "Semua mahasiswa sudah punya skripsi. Tambah akun mahasiswa di halaman Pengguna."
            : "Belum ada akun dosen. Tambah akun dosen di halaman Pengguna."}
        </p>
      </div>
    );
  }

  return (
    <form id="form-skripsi" action={action} className="grid scroll-mt-28 gap-4 sheet p-5">
      <h2 className="font-draft text-2xl font-semibold">
        {thesis ? `Ubah skripsi ${thesis.mahasiswa.nama}` : "Daftarkan skripsi"}
      </h2>
      <div className="grid gap-2">
        <Label htmlFor="judul">Judul</Label>
        <Textarea id="judul" name="judul" required minLength={10} maxLength={300} defaultValue={shown?.judul} />
      </div>
      {!thesis && (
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
      )}
      <div className="grid gap-2">
        <Label htmlFor="dosenId">Dosen pembimbing</Label>
        <select id="dosenId" name="dosenId" required defaultValue={shown?.dosenId ?? ""} className={selectClass}>
          <option value="" disabled>
            Pilih dosen
          </option>
          {dosen.map(({ id, nama }) => (
            <option key={id} value={id}>
              {nama}
            </option>
          ))}
        </select>
        {thesis && (
          <p className="text-sm text-muted-foreground">
            Pembimbing baru melihat semua catatan dan jadwal skripsi ini; pembimbing lama tidak lagi.
          </p>
        )}
      </div>
      {state.error && (
        <p role="alert" className="text-sm font-medium text-destructive">
          {state.error}
        </p>
      )}
      {state.done && (
        <p role="status" className="text-sm font-medium">
          {thesis ? "Perubahan disimpan." : "Skripsi didaftarkan. Mahasiswa sudah bisa mengirim draf."}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={pending}>
          {pending ? "Menyimpan..." : thesis ? "Simpan perubahan" : "Daftarkan skripsi"}
        </Button>
        {thesis && (
          <Link href="/admin/skripsi" className={buttonVariants({ variant: "ghost" })}>
            Tutup
          </Link>
        )}
      </div>
    </form>
  );
}
