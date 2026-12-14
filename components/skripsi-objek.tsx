import { ImageOff } from "lucide-react";
import { InlineText } from "@/components/inline-text";
import type { Objek } from "@/lib/skripsi/format";

export function gambarUrl(thesisId: string, src: string) {
  return `/api/skripsi/${thesisId}/gambar/${src}`;
}

// Nomor seperti "Tabel 2.1" ditampilkan lewat CSS, supaya tidak ikut terblok saat dosen mengutip judulnya.
export const LABEL_CLASS = "before:mr-[0.5em] before:content-[attr(data-label)]";
export const CAPTION_CLASS = `text-center leading-[1.15] ${LABEL_CLASS}`;

/** Tabel tiga garis, gambar, dan persamaan bernomor seperti pada file Word hasil unduhan. */
export function ObjekView({ objek, label, thesisId }: { objek: Objek; label: string | null; thesisId: string }) {
  switch (objek.jenis) {
    case "tabel": {
      const [head, ...body] = objek.baris;
      return (
        <figure className="my-[1em]">
          <figcaption data-label={label ?? undefined} className={`mb-[0.5em] ${CAPTION_CLASS}`}>
            <InlineText teks={objek.judul} />
          </figcaption>
          <div className="overflow-x-auto">
            <table className="mx-auto border-y-[1.5px] border-foreground text-[11pt] leading-[1.15]">
              <thead>
                <tr className="border-b border-foreground">
                  {head.map((cell, i) => (
                    <th key={i} scope="col" className="px-2 py-1 text-center font-normal">
                      {cell}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {body.map((row, r) => (
                  <tr key={r}>
                    {row.map((cell, i) => (
                      <td key={i} className="px-2 py-1">
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </figure>
      );
    }
    case "gambar":
      return (
        <figure className="my-[1em]">
          {objek.src ? (
            // Ukuran asli disimpan, jadi tata letak tidak melompat saat gambar dimuat.
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={gambarUrl(thesisId, objek.src)}
              alt={objek.judul ? `${label ?? "Gambar"}: ${objek.judul.replace(/<[^>]+>/g, "")}` : (label ?? "Gambar")}
              width={objek.lebar || undefined}
              height={objek.tinggi || undefined}
              className="mx-auto h-auto max-h-[18cm] w-auto max-w-full"
            />
          ) : (
            <div className="mx-auto flex h-32 max-w-sm items-center justify-center gap-2 rounded-md border border-dashed font-sans text-sm text-muted-foreground">
              <ImageOff aria-hidden className="size-4" />
              Gambar belum diunggah
            </div>
          )}
          <figcaption data-label={label ?? undefined} className={`mt-[0.5em] ${CAPTION_CLASS}`}>
            <InlineText teks={objek.judul} />
          </figcaption>
        </figure>
      );
    case "persamaan":
      return (
        <p className="my-[0.5em] flex items-baseline gap-4">
          <span className="flex-1 text-center">
            <InlineText teks={objek.rumus} />
          </span>
          <span data-label={label ?? undefined} className="before:content-[attr(data-label)]" />
        </p>
      );
  }
}
