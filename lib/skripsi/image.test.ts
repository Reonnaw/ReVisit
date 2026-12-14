import { describe, expect, it } from "vitest";
import { imageInfo, readLimited } from "./image";

describe("imageInfo", () => {
  it("membaca ukuran PNG", () => {
    const bytes = new Uint8Array(24);
    bytes.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    new DataView(bytes.buffer).setUint32(16, 900);
    new DataView(bytes.buffer).setUint32(20, 500);
    expect(imageInfo(bytes)).toEqual({ ext: "png", lebar: 900, tinggi: 500 });
  });

  it("membaca ukuran JPEG dari segmen SOF setelah segmen lain", () => {
    // SOI, APP0 berpanjang 4, lalu SOF0 dengan tinggi 300 dan lebar 640.
    const bytes = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x04, 0x00, 0x00, 0xff, 0xc0, 0x00, 0x11, 0x08, 0x01, 0x2c, 0x02, 0x80, 0x03, 0, 0, 0]);
    expect(imageInfo(bytes)).toEqual({ ext: "jpg", lebar: 640, tinggi: 300 });
  });

  it("menolak format lain", () => {
    expect(imageInfo(new TextEncoder().encode("GIF89a................"))).toBeNull();
  });
});

describe("readLimited", () => {
  const stream = (...chunks: number[]) =>
    new ReadableStream<Uint8Array>({
      start(controller) {
        for (const size of chunks) controller.enqueue(new Uint8Array(size).fill(7));
        controller.close();
      },
    });

  it("menggabungkan potongan selama masih di bawah batas", async () => {
    expect(await readLimited(stream(3, 4), 7)).toEqual(new Uint8Array(7).fill(7));
  });

  it("berhenti begitu melewati batas, walau tanpa Content-Length", async () => {
    expect(await readLimited(stream(4, 4, 4), 7)).toBeNull();
  });
});
