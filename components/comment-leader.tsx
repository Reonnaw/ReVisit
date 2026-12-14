"use client";

import { useEffect, useState } from "react";
import type { RevisionStatus } from "@/lib/generated/prisma/enums";

type Box = { left: number; right: number; top: number; bottom: number };

/** Kotak paling kanan dari sorotan yang terpotong beberapa baris, yaitu yang paling dekat ke panel komentar. */
function rightmost(target: Element | Range): Box | null {
  const rects = [...target.getClientRects()].filter((rect) => rect.width > 0 || rect.height > 0);
  return rects.reduce<Box | null>((best, rect) => (!best || rect.right > best.right ? rect : best), null);
}

/**
 * Garis dari kartu komentar ke teks yang dikomentari, seperti garis balon komentar di Word,
 * tetapi hanya muncul saat kartunya ditunjuk supaya naskah tetap bersih.
 */
export function CommentLeader({
  id,
  status,
  target,
}: {
  id: string;
  status: RevisionStatus;
  /** Teks yang dikomentari; dipanggil ulang setiap kali halaman atau panel digulir. */
  target: () => Element | Range | null;
}) {
  const [line, setLine] = useState<{ d: string; x: number; y: number; arah: "titik" | "atas" | "bawah" } | null>(null);

  useEffect(() => {
    let frame = 0;
    function measure() {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        // Hanya kartu di panel samping (data-leader-clip), bukan kartu di bawah paragraf pada layar sempit.
        const from = document.querySelector(`[data-leader-clip] [data-card="${id}"]`);
        const to = target();
        const a = from?.getBoundingClientRect();
        const b = to && rightmost(to);
        if (!from || !a || !b || a.width === 0) return setLine(null);
        const clip = from.closest("[data-leader-clip]")!.getBoundingClientRect();
        const sheet = (to instanceof Range ? to.commonAncestorContainer.parentElement : to)?.closest("section");
        const gutter = Math.min(Math.max(sheet?.getBoundingClientRect().right ?? b.right, b.right), a.left - 12);
        // Teks di luar layar ditunjuk dengan panah di tepi atas atau bawah area naskah, searah letaknya.
        const arah = b.bottom < clip.top ? "atas" : b.top > clip.bottom ? "bawah" : "titik";
        const x1 = arah === "titik" ? b.right : gutter;
        const y1 = arah === "atas" ? clip.top + 8 : arah === "bawah" ? clip.bottom - 8 : b.bottom;
        const x2 = a.left;
        // Kartu yang tergulir keluar panel ditunjuk dari tepi atas atau bawah panel.
        const y2 = Math.min(Math.max(a.top + 18, clip.top + 8), clip.bottom - 8);
        const bend = Math.max((x2 - gutter) / 2, 12);
        // Garis menyusuri bawah teks sampai tepi kertas, lalu melengkung ke nomor di kartu.
        setLine({ d: `M${x1} ${y1}H${gutter}C${gutter + bend} ${y1} ${x2 - bend} ${y2} ${x2} ${y2}`, x: x1, y: y1, arah });
      });
    }
    measure();
    // Tangkap gulir di mana saja: halaman, panel komentar, dan area kertas di editor.
    window.addEventListener("scroll", measure, true);
    window.addEventListener("resize", measure);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", measure, true);
      window.removeEventListener("resize", measure);
    };
  }, [id, target]);

  if (!line) return null;
  const color = `var(--status-${status.toLowerCase()})`;
  return (
    <svg aria-hidden className="pointer-events-none fixed inset-0 z-30 size-full overflow-visible motion-safe:animate-in motion-safe:fade-in">
      <path d={line.d} fill="none" stroke={color} strokeWidth={1.5} strokeLinecap="round" />
      {line.arah === "titik" ? (
        <circle cx={line.x} cy={line.y} r={3} fill={color} />
      ) : (
        <path
          d={line.arah === "atas" ? `M${line.x - 6} ${line.y + 4}L${line.x} ${line.y - 4}L${line.x + 6} ${line.y + 4}Z` : `M${line.x - 6} ${line.y - 4}L${line.x} ${line.y + 4}L${line.x + 6} ${line.y - 4}Z`}
          fill={color}
        />
      )}
    </svg>
  );
}
