import { describe, expect, it } from "vitest";
import { nextTyping, type TypingState } from "./typewriter";

describe("nextTyping", () => {
  it("mengetik, menahan, menghapus, lalu pindah ke kalimat berikutnya", () => {
    const phrases = ["ab", "c"];
    let state: TypingState = { phrase: 0, length: 0, deleting: false };
    const seen: string[] = [];
    for (let i = 0; i < 9; i++) {
      state = nextTyping(state, phrases).state;
      seen.push(phrases[state.phrase].slice(0, state.length));
    }
    // "ab" penuh muncul dua kali: sekali saat selesai diketik, sekali saat mulai mode hapus.
    expect(seen).toEqual(["a", "ab", "ab", "a", "", "", "c", "c", ""]);
    expect(nextTyping(state, phrases).state).toEqual({ phrase: 0, length: 0, deleting: false });
  });

  it("menahan kalimat yang sudah lengkap lebih lama daripada jeda mengetik", () => {
    const typing = nextTyping({ phrase: 0, length: 0, deleting: false }, ["ab"]).delay;
    const hold = nextTyping({ phrase: 0, length: 2, deleting: false }, ["ab"]).delay;
    expect(hold).toBeGreaterThan(typing);
  });
});
