"use client";

import { cn } from "cn";
import { ImagePlus, Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { gambarUrl } from "@/components/skripsi-objek";
import { Button } from "@/components/ui/button";
import type { Gambar, Objek, Persamaan, Tabel } from "@/lib/skripsi/format";
import { type Caret, RichField } from "./rich-field";

type Props<T extends Objek> = {
  objek: T;
  label: string;
  thesisId: string;
  fieldRef: (element: HTMLElement | null) => void;
  onChange: (objek: T) => void;
  onRemove: () => void;
  /** Enter di judul atau rumus membuka paragraf baru di bawahnya. */
  onEnter: (caret: Caret) => void;
  onBackspaceAtStart: () => void;
};

// Tombol pengubah tabel/gambar baru terlihat saat bloknya disentuh, supaya halaman tetap bersih.
const tools =
  "mt-2 flex flex-wrap justify-center gap-1 font-sans opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100";

export function ObjekEditor(props: Props<Objek>) {
  const { objek } = props;
  switch (objek.jenis) {
    case "tabel":
      return <TabelEditor {...(props as Props<Tabel>)} />;
    case "gambar":
      return <GambarEditor {...(props as Props<Gambar>)} />;
    case "persamaan":
      return <PersamaanEditor {...(props as Props<Persamaan>)} />;
  }
}

function Caption({
  label,
  teks,
  placeholder,
  ...props
}: Pick<Props<Objek>, "label" | "fieldRef" | "onEnter" | "onBackspaceAtStart"> & {
  teks: string;
  placeholder: string;
  onChange: (teks: string) => void;
}) {
  return (
    <div className="flex items-baseline justify-center gap-[0.5em] leading-[1.15]">
      <span className="shrink-0">{label}</span>
      <RichField teks={teks} label={`Judul ${label}`} placeholder={placeholder} className="min-w-[10em] px-1 text-left" {...props} />
    </div>
  );
}

function TabelEditor({ objek, label, fieldRef, onChange, onRemove, onEnter, onBackspaceAtStart }: Props<Tabel>) {
  const { baris } = objek;
  const columns = baris[0].length;
  const grid = useRef<HTMLTableElement>(null);
  const setRows = (next: string[][]) => onChange({ ...objek, baris: next });
  const setCell = (r: number, c: number, value: string) =>
    setRows(baris.map((row, i) => (i === r ? row.map((cell, j) => (j === c ? value : cell)) : row)));
  const focusCell = (r: number, c: number) =>
    requestAnimationFrame(() => grid.current?.querySelector<HTMLInputElement>(`[data-cell="${r}:${c}"]`)?.focus());

  // Tabel yang disalin dari Excel atau Word (dipisah tab dan baris baru) mengisi sel mulai dari sel ini.
  function onPaste(event: React.ClipboardEvent<HTMLInputElement>, r: number, c: number) {
    const text = event.clipboardData.getData("text/plain").replace(/\r/g, "").replace(/\n$/, "");
    if (!/[\t\n]/.test(text)) return;
    event.preventDefault();
    const pasted = text.split("\n").map((line) => line.split("\t").map((cell) => cell.replace(/\s+/g, " ").trim()));
    const width = Math.max(columns, c + Math.max(...pasted.map((row) => row.length)));
    const height = Math.max(baris.length, r + pasted.length);
    setRows(
      Array.from({ length: height }, (_, i) =>
        Array.from({ length: width }, (_, j) => pasted[i - r]?.[j - c] ?? baris[i]?.[j] ?? ""),
      ),
    );
  }

  function onKeyDown(event: React.KeyboardEvent<HTMLInputElement>, r: number, c: number) {
    if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
    event.preventDefault();
    if (event.ctrlKey || event.metaKey) return onEnter({ start: 0, end: 0 });
    // Enter di baris terakhir menambah baris, seperti Tab di sel terakhir Word.
    if (r === baris.length - 1) setRows([...baris, Array(columns).fill("")]);
    focusCell(r + 1, c);
  }

  return (
    <figure className="group my-[1em]">
      <Caption
        label={label}
        teks={objek.judul}
        placeholder="Judul tabel"
        fieldRef={fieldRef}
        onChange={(judul) => onChange({ ...objek, judul })}
        onEnter={() => focusCell(0, 0)}
        onBackspaceAtStart={onBackspaceAtStart}
      />
      <div className="mt-[0.5em] overflow-x-auto">
        <table ref={grid} className="mx-auto border-y-[1.5px] border-foreground text-[11pt] leading-[1.15]">
          <tbody>
            {baris.map((row, r) => (
              <tr
                key={r}
                className={cn(r === 0 ? "border-b border-foreground" : r < baris.length - 1 && "border-b border-dashed border-border")}
              >
                {row.map((cell, c) => (
                  <td key={c} className="p-0">
                    <input
                      data-cell={`${r}:${c}`}
                      value={cell}
                      aria-label={`${label}, ${r === 0 ? "judul kolom" : `baris ${r}`} ${c + 1}`}
                      placeholder={r === 0 ? `Kolom ${c + 1}` : ""}
                      onChange={(event) => setCell(r, c, event.target.value)}
                      onPaste={(event) => onPaste(event, r, c)}
                      onKeyDown={(event) => onKeyDown(event, r, c)}
                      className={cn(
                        "block min-w-16 bg-transparent px-2 py-1 field-sizing-content outline-none placeholder:text-muted-foreground/70 focus:bg-selected",
                        r === 0 && "text-center",
                      )}
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className={tools}>
        <Button type="button" variant="ghost" size="xs" onClick={() => setRows([...baris, Array(columns).fill("")])}>
          Tambah baris
        </Button>
        <Button type="button" variant="ghost" size="xs" onClick={() => setRows(baris.map((row) => [...row, ""]))}>
          Tambah kolom
        </Button>
        <Button type="button" variant="ghost" size="xs" disabled={baris.length <= 2} onClick={() => setRows(baris.slice(0, -1))}>
          Hapus baris terakhir
        </Button>
        <Button type="button" variant="ghost" size="xs" disabled={columns <= 1} onClick={() => setRows(baris.map((row) => row.slice(0, -1)))}>
          Hapus kolom terakhir
        </Button>
        <Button type="button" variant="ghost" size="xs" onClick={() => onEnter({ start: 0, end: 0 })} title="Ctrl+Enter dari sel mana pun">
          Paragraf di bawahnya
        </Button>
        <Button type="button" variant="ghost" size="xs" onClick={onRemove}>
          <Trash2 aria-hidden />
          Hapus tabel
        </Button>
      </div>
      <p className="mt-1 text-center font-sans text-xs text-muted-foreground opacity-0 transition-opacity group-focus-within:opacity-100">
        Salin sel dari Excel atau Word lalu tempel ke satu sel untuk mengisi semuanya sekaligus.
      </p>
    </figure>
  );
}

const MAX_SIDE = 2400;

/** Gambar besar diperkecil di browser sebelum diunggah. */
async function prepareImage(file: File): Promise<Blob> {
  if (file.type !== "image/png" && file.type !== "image/jpeg") throw new Error("Gunakan gambar PNG atau JPG.");
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  if (scale === 1 && file.size <= 2 * 1024 * 1024) {
    bitmap.close();
    return file;
  }
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Gambar tidak bisa diproses."))), file.type, 0.9),
  );
}

function GambarEditor({ objek, label, thesisId, fieldRef, onChange, onRemove, onEnter, onBackspaceAtStart }: Props<Gambar>) {
  const [status, setStatus] = useState<{ state: "siap" | "unggah" } | { state: "gagal"; pesan: string }>({ state: "siap" });
  const input = useRef<HTMLInputElement>(null);
  // Judul yang diketik selama gambar diunggah tidak boleh tertimpa.
  const latest = useRef(objek);
  useEffect(() => {
    latest.current = objek;
  });

  async function upload(file: File) {
    setStatus({ state: "unggah" });
    try {
      const body = await prepareImage(file);
      const response = await fetch(`/api/skripsi/${thesisId}/gambar`, { method: "POST", body, headers: { "Content-Type": body.type } });
      const result = (await response.json().catch(() => ({}))) as { src?: string; lebar?: number; tinggi?: number; error?: string };
      if (!response.ok || !result.src) throw new Error(result.error ?? "Gambar gagal diunggah. Coba lagi.");
      onChange({ ...latest.current, src: result.src, lebar: result.lebar ?? 0, tinggi: result.tinggi ?? 0 });
      setStatus({ state: "siap" });
    } catch (error) {
      setStatus({ state: "gagal", pesan: error instanceof Error ? error.message : "Gambar gagal diunggah. Coba lagi." });
    }
  }

  return (
    <figure
      className="group my-[1em]"
      onDragOver={(event) => event.preventDefault()}
      onDrop={(event) => {
        event.preventDefault();
        const file = event.dataTransfer.files[0];
        if (file) upload(file);
      }}
    >
      {objek.src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={gambarUrl(thesisId, objek.src)}
          alt={label}
          width={objek.lebar || undefined}
          height={objek.tinggi || undefined}
          className={cn("mx-auto h-auto max-h-[18cm] w-auto max-w-full", status.state === "unggah" && "opacity-50")}
        />
      ) : (
        <div className="mx-auto flex max-w-md flex-col items-center gap-2 rounded-lg border-2 border-dashed px-4 py-8 text-center font-sans text-sm text-muted-foreground">
          <ImagePlus aria-hidden className="size-6" />
          <p>{status.state === "unggah" ? "Mengunggah gambar..." : "Seret gambar ke sini, atau"}</p>
          <Button type="button" variant="outline" disabled={status.state === "unggah"} onClick={() => input.current?.click()}>
            Pilih gambar
          </Button>
          <p className="text-xs">PNG atau JPG, paling besar 5 MB</p>
        </div>
      )}
      <input
        ref={input}
        type="file"
        accept="image/png,image/jpeg"
        tabIndex={-1}
        aria-hidden
        className="sr-only"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) upload(file);
        }}
      />
      {status.state === "gagal" && (
        <p role="alert" className="mt-2 text-center font-sans text-sm font-medium text-destructive">
          {status.pesan}
        </p>
      )}
      <div className="mt-[0.5em]">
        <Caption
          label={label}
          teks={objek.judul}
          placeholder="Judul gambar"
          fieldRef={fieldRef}
          onChange={(judul) => onChange({ ...objek, judul })}
          onEnter={onEnter}
          onBackspaceAtStart={onBackspaceAtStart}
        />
      </div>
      <div className={tools}>
        {objek.src && (
          <Button type="button" variant="ghost" size="xs" disabled={status.state === "unggah"} onClick={() => input.current?.click()}>
            Ganti gambar
          </Button>
        )}
        <Button type="button" variant="ghost" size="xs" onClick={onRemove}>
          <Trash2 aria-hidden />
          Hapus gambar
        </Button>
      </div>
    </figure>
  );
}

function PersamaanEditor({ objek, label, fieldRef, onChange, onRemove, onEnter, onBackspaceAtStart }: Props<Persamaan>) {
  return (
    <div className="group relative my-[0.5em] flex items-baseline gap-4">
      <RichField
        teks={objek.rumus}
        label={`Persamaan ${label}`}
        placeholder="Tulis rumus, mis. Y = a + bX"
        className="flex-1 px-1 text-center"
        fieldRef={fieldRef}
        onChange={(rumus) => onChange({ ...objek, rumus })}
        onEnter={onEnter}
        onBackspaceAtStart={onBackspaceAtStart}
      />
      <span className="shrink-0">{label}</span>
      <Button
        type="button"
        variant="ghost"
        size="icon-xs"
        aria-label={`Hapus persamaan ${label}`}
        onClick={onRemove}
        className="absolute top-0 -right-9 opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100"
      >
        <Trash2 aria-hidden />
      </Button>
    </div>
  );
}
