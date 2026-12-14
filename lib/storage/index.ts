import "server-only";
import { supabaseStorage } from "./supabase";

/** Penyimpanan file draf. Ganti implementasinya di sini jika pindah dari Supabase. */
export interface DraftStorage {
  /** URL sekali pakai agar browser bisa mengunggah langsung tanpa lewat server. */
  createUploadUrl(key: string): Promise<string>;
  download(key: string): Promise<Uint8Array>;
  /** Menimpa file yang sudah ada di alamat yang sama. */
  upload(key: string, bytes: Uint8Array, contentType: string): Promise<void>;
  move(from: string, to: string): Promise<void>;
  remove(key: string): Promise<void>;
  /** URL unduhan yang kedaluwarsa dalam 60 detik. */
  createDownloadUrl(key: string, fileName: string): Promise<string>;
}

export const storage: DraftStorage = supabaseStorage;

export function draftFileKey(thesisId: string, nomor: number) {
  return `${thesisId}/v${nomor}.docx`;
}
