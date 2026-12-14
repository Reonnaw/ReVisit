import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Source_Serif_4, Tinos } from "next/font/google";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
});

const sourceSerif = Source_Serif_4({
  variable: "--font-source-serif",
  subsets: ["latin"],
});

// Ukurannya sama dengan Times New Roman, untuk perangkat yang tidak memilikinya.
const tinos = Tinos({
  variable: "--font-tinos",
  subsets: ["latin"],
  weight: ["400", "700"],
  style: ["normal", "italic"],
  preload: false,
});

export const metadata: Metadata = {
  title: { default: "ReVisit", template: "%s | ReVisit" },
  description:
    "Web bimbingan skripsi. Dosen cukup meninjau bagian yang berubah di setiap revisi.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="id"
      data-scroll-behavior="smooth"
      className={`${jakarta.variable} ${sourceSerif.variable} ${tinos.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
