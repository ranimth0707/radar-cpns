import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { Shell } from "@/components/Shell";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
});

const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;

export const metadata: Metadata = {
  // WhatsApp dan media sosial hanya mau alamat gambar yang lengkap.
  metadataBase: new URL(host ? `https://${host}` : "http://localhost:3000"),
  title: "Bekal CPNS: cek hoaks, tanya aturan, latihan SKD",
  description:
    "Bantu pelamar CPNS cek hoaks, tanya jadwal dan aturan, plus latihan SKD. Setiap jawaban ada tautan sumbernya. Bukan situs resmi BKN/SSCASN.",
  icons: { icon: "/favicon.svg" },
  openGraph: {
    title: "Bekal CPNS",
    description: "Cek hoaks CPNS, tanya aturan, dan latihan SKD.",
    images: [{ url: "/og.jpg", width: 1200, height: 630, alt: "Bekal CPNS. Dapat kabar CPNS? Cek dulu." }],
    locale: "id_ID",
    type: "website",
  },
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body className={`${jakarta.variable} antialiased`}>
        <Shell>{children}</Shell>
      </body>
    </html>
  );
}
