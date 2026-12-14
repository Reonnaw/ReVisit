import { requireUser } from "@/lib/auth/guard";
import { UserError } from "@/lib/services/errors";
import { MAX_GAMBAR_BYTES, uploadGambar } from "@/lib/services/gambar";

/** Mengunggah gambar naskah dari editor. Isinya dikirim apa adanya sebagai badan permintaan. */
export async function POST(request: Request, ctx: RouteContext<"/api/skripsi/[thesisId]/gambar">) {
  const { thesisId } = await ctx.params;
  const user = await requireUser();
  if (Number(request.headers.get("content-length") ?? 0) > MAX_GAMBAR_BYTES) {
    return Response.json({ error: "Ukuran gambar melebihi 5 MB." }, { status: 413 });
  }
  try {
    const bytes = new Uint8Array(await request.arrayBuffer());
    return Response.json(await uploadGambar(user, thesisId, bytes));
  } catch (error) {
    if (error instanceof UserError) return Response.json({ error: error.message }, { status: 400 });
    throw error;
  }
}
