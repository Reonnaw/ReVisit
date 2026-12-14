import { requireUser } from "@/lib/auth/guard";
import { readGambar } from "@/lib/services/gambar";

export async function GET(_request: Request, ctx: RouteContext<"/api/skripsi/[thesisId]/gambar/[file]">) {
  const { thesisId, file } = await ctx.params;
  const user = await requireUser();
  const bytes = await readGambar(user, thesisId, file);
  if (!bytes) return new Response("Gambar tidak ditemukan.", { status: 404 });
  return new Response(Buffer.from(bytes), {
    headers: {
      "Content-Type": file.endsWith(".png") ? "image/png" : "image/jpeg",
      // Nama file adalah hash isinya, jadi isinya tidak pernah berubah.
      "Cache-Control": "private, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
