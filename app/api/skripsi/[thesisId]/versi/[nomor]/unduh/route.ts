import { requireUser } from "@/lib/auth/guard";
import { getVersionDownloadUrl } from "@/lib/services/version";

export async function GET(_request: Request, ctx: RouteContext<"/api/skripsi/[thesisId]/versi/[nomor]/unduh">) {
  const { thesisId, nomor } = await ctx.params;
  const user = await requireUser();
  const nomorVersi = Number(nomor);
  const url = Number.isInteger(nomorVersi)
    ? await getVersionDownloadUrl(user, thesisId, nomorVersi)
    : null;
  if (!url) return new Response("File tidak ditemukan.", { status: 404 });
  return Response.redirect(url, 302);
}
