import { describe, expect, it } from "vitest";
import { highlightSegments } from "./highlight";

describe("highlightSegments", () => {
  const teks = "Data dikumpulkan melalui wawancara dan observasi.";

  it("mengembalikan satu segmen jika tidak ada kutipan", () => {
    expect(highlightSegments(teks, [])).toEqual([{ text: teks, marked: false }]);
  });

  it("menyorot kutipan di tengah paragraf", () => {
    expect(highlightSegments(teks, ["melalui wawancara"])).toEqual([
      { text: "Data dikumpulkan ", marked: false },
      { text: "melalui wawancara", marked: true },
      { text: " dan observasi.", marked: false },
    ]);
  });

  it("menggabungkan kutipan yang tumpang tindih dan mengabaikan yang tidak ditemukan", () => {
    expect(highlightSegments(teks, ["wawancara dan", "melalui wawancara", "kuesioner"])).toEqual([
      { text: "Data dikumpulkan ", marked: false },
      { text: "melalui wawancara dan", marked: true },
      { text: " observasi.", marked: false },
    ]);
  });

  it("menyorot seluruh paragraf jika kutipan sama dengan teksnya", () => {
    expect(highlightSegments(teks, [teks])).toEqual([{ text: teks, marked: true }]);
  });
});
