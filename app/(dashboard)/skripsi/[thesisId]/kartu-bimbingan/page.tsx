import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { requireUser } from "@/lib/auth/guard";
import { formatTanggalSaja } from "@/lib/labels";
import { getGuidanceCard } from "@/lib/services/session";
import { PrintButton } from "./print-button";

export const metadata: Metadata = { title: "Kartu bimbingan" };

type Props = Pick<PageProps<"/skripsi/[thesisId]/kartu-bimbingan">, "params">;

export default function GuidanceCardPage({ params }: Props) {
  return (
    <Suspense fallback={<p className="text-muted-foreground">Menyiapkan kartu bimbingan...</p>}>
      <GuidanceCard params={params} />
    </Suspense>
  );
}

const cellClass = "border border-foreground/60 px-2 py-1.5 align-top print:border-black";

async function GuidanceCard({ params }: Props) {
  const { thesisId } = await params;
  const user = await requireUser();
  const thesis = await getGuidanceCard(user, thesisId);
  if (!thesis) notFound();

  const identity = [
    ["Nama", thesis.mahasiswa.nama],
    ["NIM", thesis.mahasiswa.nimNidn],
    ["Judul skripsi", thesis.judul],
    ["Dosen pembimbing", thesis.dosen.nama],
  ];

  return (
    <>
      <div className="mx-auto mb-6 flex max-w-[21cm] flex-wrap items-center justify-between gap-4 print:hidden">
        <Link
          href={`/skripsi/${thesis.id}`}
          className="inline-flex items-center gap-2 rounded-md text-sm font-medium text-primary hover:underline focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          <ArrowLeft aria-hidden className="size-4" />
          Kembali ke detail skripsi
        </Link>
        {thesis.sessions.length > 0 && <PrintButton />}
      </div>

      {/* Saat dicetak, kertasnya sendiri yang menjadi lembar: tanpa bingkai, bayangan, atau warna mode gelap. */}
      <article className="mx-auto max-w-[21cm] sheet px-5 py-8 font-skripsi text-[12pt] leading-normal sm:p-[2cm] print:max-w-none print:border-0 print:bg-white print:p-0 print:text-black print:shadow-none">
        <h1 className="text-center text-[14pt] font-bold">KARTU BIMBINGAN SKRIPSI</h1>

        <dl className="mt-8 grid gap-1">
          {identity.map(([label, value]) => (
            <div key={label} className="grid sm:grid-cols-[10rem_1fr] print:grid-cols-[10rem_1fr]">
              <dt>{label}</dt>
              <dd className="font-bold sm:font-normal sm:before:content-[':_'] print:font-normal print:before:content-[':_']">{value}</dd>
            </div>
          ))}
        </dl>

        {thesis.sessions.length === 0 ? (
          <p className="mt-8">
            Belum ada bimbingan yang selesai. Kartu ini terisi setelah dosen menandai bimbingan selesai dan menulis ringkasannya.
          </p>
        ) : (
          <>
            <div className="mt-8 overflow-x-auto print:overflow-visible">
              <table className="w-full min-w-xl border-collapse text-left text-[11pt] print:min-w-0">
                <thead>
                  <tr>
                    <th scope="col" className={`${cellClass} w-10 text-center`}>No.</th>
                    <th scope="col" className={`${cellClass} w-40`}>Tanggal</th>
                    <th scope="col" className={cellClass}>Hasil bimbingan</th>
                    <th scope="col" className={`${cellClass} w-24 text-center`}>Paraf</th>
                  </tr>
                </thead>
                <tbody>
                  {thesis.sessions.map(({ id, tanggal, slotMulai, slotSelesai, ringkasan }, i) => (
                    <tr key={id} className="break-inside-avoid">
                      <td className={`${cellClass} text-center tabular-nums`}>{i + 1}</td>
                      <td className={cellClass}>
                        {formatTanggalSaja(tanggal)}
                        <br />
                        {slotMulai}–{slotSelesai}
                      </td>
                      <td className={`${cellClass} whitespace-pre-line`}>{ringkasan}</td>
                      <td className={cellClass} />
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-12 ml-auto w-64 break-inside-avoid">
              <p>Dosen pembimbing,</p>
              <p className="mt-20 font-bold underline">{thesis.dosen.nama}</p>
              <p>NIDN {thesis.dosen.nimNidn}</p>
            </div>
          </>
        )}
      </article>
    </>
  );
}
