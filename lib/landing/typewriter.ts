export type TypingState = { phrase: number; length: number; deleting: boolean };

const TYPE_MS = 70;
const DELETE_MS = 35;
const HOLD_MS = 1800;
const NEXT_PHRASE_MS = 300;

/** Langkah berikutnya efek mengetik: tambah atau hapus satu huruf, lalu ganti kalimat. */
export function nextTyping(
  { phrase, length, deleting }: TypingState,
  phrases: readonly string[],
): { state: TypingState; delay: number } {
  if (!deleting) {
    return length < phrases[phrase].length
      ? { state: { phrase, length: length + 1, deleting }, delay: TYPE_MS }
      : { state: { phrase, length, deleting: true }, delay: HOLD_MS };
  }
  return length > 0
    ? { state: { phrase, length: length - 1, deleting }, delay: DELETE_MS }
    : { state: { phrase: (phrase + 1) % phrases.length, length: 0, deleting: false }, delay: NEXT_PHRASE_MS };
}
