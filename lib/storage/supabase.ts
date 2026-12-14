import "server-only";
import { createClient } from "@supabase/supabase-js";
import type { DraftStorage } from ".";

const BUCKET = "drafts";
const DOWNLOAD_URL_SECONDS = 60;

let bucket: ReturnType<ReturnType<typeof createClient>["storage"]["from"]> | undefined;

// Dibuat saat pertama dipakai, supaya build tetap jalan tanpa env Supabase.
function getBucket() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error("SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY belum diisi di .env");
  }
  bucket ??= createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  }).storage.from(BUCKET);
  return bucket;
}

function unwrap<T>({ data, error }: { data: T | null; error: Error | null }): T {
  if (error || data === null) throw error ?? new Error("Respons Supabase Storage kosong");
  return data;
}

export const supabaseStorage: DraftStorage = {
  async createUploadUrl(key) {
    return unwrap(await getBucket().createSignedUploadUrl(key)).signedUrl;
  },
  async download(key) {
    const blob = unwrap(await getBucket().download(key));
    return new Uint8Array(await blob.arrayBuffer());
  },
  async upload(key, bytes, contentType) {
    unwrap(await getBucket().upload(key, bytes, { contentType, upsert: true }));
  },
  async move(from, to) {
    unwrap(await getBucket().move(from, to));
  },
  async remove(key) {
    unwrap(await getBucket().remove([key]));
  },
  async createDownloadUrl(key, fileName) {
    const result = await getBucket().createSignedUrl(key, DOWNLOAD_URL_SECONDS, {
      download: fileName,
    });
    return unwrap(result).signedUrl;
  },
};
