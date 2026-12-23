"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

const LINKS = [
  { href: "/", label: "Beranda" },
  { href: "/cek", label: "Cek" },
  { href: "/tanya", label: "Tanya" },
  { href: "/latihan", label: "Latihan" },
];

export function Shell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [name, setName] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => setName(d.user?.name ?? null))
      .catch(() => undefined);
    fetch("/api/track", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ path: pathname }),
    }).catch(() => undefined);
  }, [pathname]);

  return (
    <>
      <header className="shell" style={{ paddingBottom: 0 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
          <Link href="/" style={{ textDecoration: "none" }}>
            <div style={{ fontSize: 13, fontWeight: 800, letterSpacing: 0.4, color: "var(--teal)" }}>RADAR CPNS</div>
            <div style={{ fontSize: 12 }} className="muted">Cek dulu, baru percaya</div>
          </Link>
          <Link href={name ? "/latihan" : "/masuk"} className="pill" style={{ textDecoration: "none" }}>
            {name ? name : "Masuk"}
          </Link>
        </div>
      </header>
      <main className="shell">{children}</main>
      <footer className="shell" style={{ paddingTop: 0, paddingBottom: 132 }}>
        <p className="disclaimer">
          Bukan situs resmi BKN/SSCASN. Radar CPNS alat bantu independen. Selalu cocokkan ke{" "}
          <a href="https://sscasn.bkn.go.id/" target="_blank" rel="noreferrer">sscasn.bkn.go.id</a>.
          Jangan unggah KTP, KK, atau dokumen identitas. Kalau ada berkas, tempel teksnya saja.
        </p>
        <p className="disclaimer">
          <Link href="/tentang">Cara kami kerja</Link>
          {" · "}
          <Link href="/daftar">Daftar</Link>
        </p>
      </footer>
      <nav className="nav" aria-label="Menu utama">
        {LINKS.map((link) => (
          <Link key={link.href} href={link.href} data-active={pathname === link.href}>
            {link.label}
          </Link>
        ))}
      </nav>
    </>
  );
}
