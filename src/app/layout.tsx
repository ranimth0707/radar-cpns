import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { Shell } from "@/components/Shell";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
});

export const metadata: Metadata = {
  title: "Bekal CPNS: cek hoaks, tanya aturan, latihan SKD",
  description:
    "Bantu pelamar CPNS cek hoaks, tanya jadwal dan aturan, plus latihan SKD. Setiap jawaban ada tautan sumbernya. Bukan situs resmi BKN/SSCASN.",
  icons: { icon: "/favicon.svg" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <head>
        <meta property="og:title" content="Bekal CPNS" />
        <meta property="og:image" content="/og.jpg" />
        <meta property="og:image:type" content="image/jpeg" />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta name="twitter:card" content="summary_large_image" />
      </head>
      <body className={`${jakarta.variable} antialiased`}>
        <Shell>{children}</Shell>
      </body>
    </html>
  );
}
