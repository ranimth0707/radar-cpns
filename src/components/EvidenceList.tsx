import type { Evidence } from "@/lib/types";

export function EvidenceList({ items }: { items: Evidence[] }) {
  if (!items.length) return <p className="muted">Belum ada tautan sumber.</p>;
  return (
    <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: 10 }}>
      {items.map((item) => (
        <li key={item.url} className="card" style={{ padding: 12 }}>
          <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 4 }}>
            <span className="pill">{item.kind === "resmi" ? "Resmi" : item.kind === "berita" ? "Berita" : "Sumber"}</span>
            <span className="muted" style={{ fontSize: 12 }}>{item.source}</span>
          </div>
          <a href={item.url} target="_blank" rel="noreferrer" style={{ fontWeight: 700 }}>
            {item.title}
          </a>
          {item.excerpt ? <p className="muted" style={{ margin: "6px 0 0", fontSize: 14 }}>{item.excerpt}</p> : null}
        </li>
      ))}
    </ul>
  );
}
