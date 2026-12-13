import { requireUser } from "@/lib/auth/guard";
import { DOCX_MIME } from "@/lib/docx/limits";
import { getVersionDownload } from "@/lib/services/version";

export async function GET(_request: Request, ctx: RouteContext<"/api/skripsi/[thesisId]/versi/[nomor]/unduh">) {
  const { thesisId, nomor } = await ctx.params;
  const user = await requireUser();
  const nomorVersi = Number(nomor);
  const file = Number.isInteger(nomorVersi)
    ? await getVersionDownload(user, thesisId, nomorVersi)
    : null;
  if (!file) return new Response("File tidak ditemukan.", { status: 404 });
  if ("url" in file) return Response.redirect(file.url, 302);
  return new Response(Buffer.from(file.bytes), {
    headers: {
      "Content-Type": DOCX_MIME,
      "Content-Disposition": `attachment; filename="skripsi-v${nomorVersi}.docx"`,
    },
  });
}
