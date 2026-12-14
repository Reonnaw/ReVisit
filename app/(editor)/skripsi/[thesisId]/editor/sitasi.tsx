"use client";

import { cn } from "cn";
import { BookMarked, FileUp, TriangleAlert } from "lucide-react";
import { Popover } from "radix-ui";
import { useDeferredValue, useId, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import type { Block } from "@/lib/editor/blocks";
import { type Kind, plainText } from "@/lib/skripsi/format";
import { formatApa, labelSitasi, parseReferensi, periksaSitasi, type Sitasi } from "@/lib/skripsi/pustaka";

const NOT_BODY = new Set<Kind>(["pustaka", "judulBab", "judulBagian", "sisipan"]);
const MAX_FILE_BYTES = 5 * 1024 * 1024;

/**
 * Sitasi dan daftar pustaka: impor referensi dari Mendeley/Zotero, sisipkan sitasi di kursor,
 * dan periksa sitasi yang tidak ada di daftar pustaka atau entri yang tidak pernah disitasi.
 */
export function SitasiMenu({
  blocks,
  kinds,
  canInsert,
  onInsert,
  onImport,
  onJump,
}: {
  blocks: Block[];
  kinds: Kind[];
  canInsert: boolean;
  onInsert: (text: string) => void;
  onImport: (entries: string[]) => number;
  onJump: (key: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [message, setMessage] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const file = useRef<HTMLInputElement>(null);
  const searchId = useId();

  // Pemeriksaan ikut berjalan saat mengetik, jadi ditunda agar ketikan tetap ringan.
  const deferredBlocks = useDeferredValue(blocks);
  const deferredKinds = useDeferredValue(kinds);
  const { entries, missing } = useMemo(() => {
    const body: Block[] = [];
    const pustaka: Block[] = [];
    deferredBlocks.forEach((block, i) => {
      if (!block.teks.trim()) return;
      if (deferredKinds[i] === "pustaka") pustaka.push(block);
      else if (!NOT_BODY.has(deferredKinds[i])) body.push(block);
    });
    const check = periksaSitasi(
      body.map(({ teks }) => plainText(teks)),
      pustaka.map(({ teks }) => plainText(teks)),
    );
    return {
      entries: check.entri.map((entry, i) => ({ ...entry, key: pustaka[i].key })),
      missing: check.tanpaEntri.map(({ label, paragraf }) => ({ label, key: body[paragraf].key })),
    };
  }, [deferredBlocks, deferredKinds]);

  const shown = entries.filter(({ teks }) => teks.toLocaleLowerCase("id").includes(query.trim().toLocaleLowerCase("id")));
  const unused = entries.filter(({ sitasi, jumlah }) => sitasi && jumlah === 0).length;

  function insert(sitasi: Sitasi, gaya: "kurung" | "naratif") {
    onInsert(labelSitasi(sitasi, gaya));
    setOpen(false);
  }

  async function importFile(chosen: File) {
    if (chosen.size > MAX_FILE_BYTES) return setMessage({ tone: "error", text: "File terlalu besar. Ekspor sebagian referensi saja." });
    const refs = parseReferensi(await chosen.text()).filter(({ judul }) => judul);
    if (refs.length === 0) {
      return setMessage({ tone: "error", text: "Tidak ada referensi yang terbaca. Pastikan filenya BibTeX (.bib) atau RIS (.ris)." });
    }
    const added = onImport(refs.map(formatApa));
    const skipped = refs.length - added;
    setMessage({
      tone: "ok",
      text: `${added} referensi masuk ke DAFTAR PUSTAKA${skipped > 0 ? `, ${skipped} sudah ada` : ""}. Periksa ejaan judulnya, karena ditulis apa adanya dari file.`,
    });
  }

  return (
    <Popover.Root
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) setMessage(null);
      }}
    >
      <Popover.Trigger asChild>
        <Button type="button" variant="ghost" title="Sitasi dan daftar pustaka">
          <BookMarked aria-hidden />
          Sitasi
          {missing.length > 0 && (
            <span className="rounded-full bg-warning-background px-1.5 text-xs font-semibold tabular-nums ring-1 ring-warning ring-inset">
              {missing.length}
              <span className="sr-only"> sitasi tanpa entri pustaka</span>
            </span>
          )}
        </Button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="start"
          sideOffset={4}
          // Fokus kembali ke paragraf (lewat onInsert), bukan ke tombol Sitasi.
          onCloseAutoFocus={(event) => event.preventDefault()}
          data-format-tools
          className="z-50 flex max-h-[min(36rem,calc(100vh-7rem))] w-[28rem] max-w-[calc(100vw-1rem)] flex-col rounded-lg border bg-popover text-sm text-popover-foreground shadow-md"
        >
          <div className="border-b p-3">
            <label htmlFor={searchId} className="sr-only">
              Cari di daftar pustaka
            </label>
            <input
              id={searchId}
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Cari penulis atau judul"
              className="h-9 w-full rounded-md border bg-background px-3 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            />
            <p className="mt-2 text-xs text-muted-foreground">
              {canInsert
                ? "Klik entri untuk menyisipkan (Penulis, Tahun) di posisi kursor."
                : "Klik dulu di paragraf tempat sitasi akan ditulis."}
            </p>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto p-1">
            {missing.length > 0 && (
              <section aria-label="Sitasi tanpa entri pustaka" className="m-1 mb-2 rounded-md bg-warning-background p-2">
                <p className="flex items-center gap-1.5 font-medium">
                  <TriangleAlert aria-hidden className="size-4 text-warning" />
                  {missing.length} sitasi belum ada di daftar pustaka
                </p>
                <ul className="mt-1 flex flex-wrap gap-1">
                  {missing.map(({ label, key }) => (
                    <li key={label}>
                      <button
                        type="button"
                        onClick={() => {
                          setOpen(false);
                          onJump(key);
                        }}
                        className="rounded px-1.5 py-0.5 text-left underline decoration-warning underline-offset-2 hover:bg-background focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                      >
                        ({label})
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {entries.length === 0 ? (
              <p className="px-2 py-3 text-muted-foreground">
                Daftar pustaka masih kosong. Impor dari Mendeley atau Zotero, atau tulis entrinya di bagian DAFTAR PUSTAKA.
              </p>
            ) : (
              <ul aria-label="Entri daftar pustaka">
                {shown.map(({ key, teks, sitasi, jumlah }) => (
                  <li key={key} className="flex items-start gap-1 rounded-md px-1 hover:bg-muted">
                    <button
                      type="button"
                      disabled={!sitasi || !canInsert}
                      onClick={() => sitasi && insert(sitasi, "kurung")}
                      className="min-w-0 flex-1 rounded-md px-1 py-1.5 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-default"
                    >
                      <span className="flex items-baseline justify-between gap-2">
                        <span className="font-medium">{sitasi ? labelSitasi(sitasi, "kurung") : "Tahun tidak terbaca"}</span>
                        <span className={cn("shrink-0 text-xs", jumlah === 0 ? "text-muted-foreground" : "text-accent-foreground")}>
                          {jumlah === 0 ? "belum disitasi" : `disitasi ${jumlah}×`}
                        </span>
                      </span>
                      <span className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">{teks}</span>
                    </button>
                    {sitasi && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="xs"
                        disabled={!canInsert}
                        title={`Sisipkan ${labelSitasi(sitasi, "naratif")}`}
                        onClick={() => insert(sitasi, "naratif")}
                        className="mt-1 shrink-0"
                      >
                        Naratif
                      </Button>
                    )}
                  </li>
                ))}
                {shown.length === 0 && <li className="px-2 py-3 text-muted-foreground">Tidak ada entri yang cocok.</li>}
              </ul>
            )}
          </div>

          <div className="border-t p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => file.current?.click()}>
                <FileUp aria-hidden />
                Impor dari Mendeley / Zotero
              </Button>
              {unused > 0 && <span className="text-xs text-muted-foreground">{unused} entri belum disitasi</span>}
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              Di Mendeley, pilih referensinya lalu ekspor sebagai BibTeX (.bib) atau RIS (.ris). Entri ditulis gaya APA dan diurutkan
              menurut abjad.
            </p>
            {message && (
              <p role={message.tone === "error" ? "alert" : "status"} className={cn("mt-2 text-xs font-medium", message.tone === "error" && "text-destructive")}>
                {message.text}
              </p>
            )}
            <input
              ref={file}
              type="file"
              accept=".bib,.ris,.txt"
              tabIndex={-1}
              aria-hidden
              className="sr-only"
              onChange={(event) => {
                const chosen = event.target.files?.[0];
                event.target.value = "";
                if (chosen) importFile(chosen);
              }}
            />
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
