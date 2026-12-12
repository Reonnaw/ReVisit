export type Segment = { text: string; marked: boolean };

/** Memecah teks paragraf agar setiap kutipan bisa disorot. Kutipan yang tumpang tindih digabung. */
export function highlightSegments(teks: string, kutipan: string[]): Segment[] {
  const ranges = kutipan
    .filter(Boolean)
    .map((k) => [teks.indexOf(k), teks.indexOf(k) + k.length] as const)
    .filter(([start]) => start >= 0)
    .sort((a, b) => a[0] - b[0]);

  const merged: [number, number][] = [];
  for (const [start, end] of ranges) {
    const last = merged.at(-1);
    if (last && start <= last[1]) last[1] = Math.max(last[1], end);
    else merged.push([start, end]);
  }

  const segments: Segment[] = [];
  let cursor = 0;
  for (const [start, end] of merged) {
    if (start > cursor) segments.push({ text: teks.slice(cursor, start), marked: false });
    segments.push({ text: teks.slice(start, end), marked: true });
    cursor = end;
  }
  if (cursor < teks.length) segments.push({ text: teks.slice(cursor), marked: false });
  return segments;
}
