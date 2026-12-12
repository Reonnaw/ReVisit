// Dipakai di browser dan server, jadi tidak boleh mengimpor modul Node.
export const MAX_DOCX_BYTES = 10 * 1024 * 1024;
export const DOCX_MIME =
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

export function rejectReasonForFileName(name: string): string | null {
  const lower = name.toLowerCase();
  if (lower.endsWith(".docx")) return null;
  if (lower.endsWith(".pdf")) {
    return "File PDF tidak bisa diimpor. Buka naskah di Word, lalu simpan sebagai .docx.";
  }
  if (lower.endsWith(".doc")) {
    return "Format .doc lama tidak didukung. Buka di Word, lalu pilih Simpan Sebagai .docx.";
  }
  return "Hanya file Word .docx yang bisa diimpor.";
}
