/** Jenis dan ukuran gambar PNG atau JPEG dari isi filenya; null untuk format lain. */
export function imageInfo(bytes: Uint8Array): { ext: "png" | "jpg"; lebar: number; tinggi: number } | null {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const png = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (bytes.length >= 24 && png.every((byte, i) => bytes[i] === byte)) {
    return { ext: "png", lebar: view.getUint32(16), tinggi: view.getUint32(20) };
  }
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8) return null;
  // Ukuran JPEG ada di segmen SOF (FFC0-FFCF, kecuali C4, C8, CC).
  let i = 2;
  while (i + 9 < bytes.length) {
    if (bytes[i] !== 0xff) {
      i++;
      continue;
    }
    const marker = bytes[i + 1];
    if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
      return { ext: "jpg", lebar: view.getUint16(i + 7), tinggi: view.getUint16(i + 5) };
    }
    i += 2 + view.getUint16(i + 2);
  }
  return null;
}
