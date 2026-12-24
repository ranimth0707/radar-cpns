"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Icon } from "@/components/Icon";
import { Logo } from "@/components/Logo";

const LINKS = [
  { href: "/", icon: "beranda", label: "Beranda" },
  { href: "/cek", icon: "cek", label: "Cek hoaks" },
  { href: "/tanya", icon: "tanya", label: "Tanya" },
  { href: "/latihan", icon: "latihan", label: "Latihan" },
] as const;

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

  const current = (href: string) => (pathname === href ? "page" : undefined);

  return (
    <div className="sheet">
      <header className="top">
        <Link href="/" className="brand">
          <Logo />
          Bekal CPNS
        </Link>
        <nav className="menu" aria-label="Menu utama">
          {LINKS.map((link) => (
            <Link key={link.href} href={link.href} aria-current={current(link.href)}>{link.label}</Link>
          ))}
        </nav>
        <Link href="/masuk" className="account">{name ?? "Masuk"}</Link>
      </header>
      <main className="page">{children}</main>
      <footer className="foot">
        <p>
          Bekal CPNS alat bantu independen, bukan situs resmi BKN atau SSCASN. Keputusan akhir selalu ada di{" "}
          <a href="https://sscasn.bkn.go.id/" target="_blank" rel="noreferrer">sscasn.bkn.go.id</a>. Jangan pernah
          menempel NIK, KTP, atau KK di sini.
        </p>
        <nav aria-label="Tautan lain">
          <Link href="/tentang">Cara kami menilai</Link>
          <Link href="/daftar">Daftar akun</Link>
        </nav>
      </footer>
      <nav className="tabs" aria-label="Menu utama">
        {LINKS.map((link) => (
          <Link key={link.href} href={link.href} aria-current={current(link.href)}>
            <Icon name={link.icon} />
            {link.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
