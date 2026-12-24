import { plainExcerpt } from "@/lib/sources";
import type { Evidence } from "@/lib/types";

const KIND = { resmi: "Sumber resmi", berita: "Media", lain: "Sumber lain" };
const ORDER = { resmi: 0, berita: 1, lain: 2 };
const FIRST = 3;

function Row({ item }: { item: Evidence }) {
  return (
    <li>
      <div className="tag" data-kind={item.kind}>{KIND[item.kind]} · {item.source}</div>
      <a href={item.url} target="_blank" rel="noreferrer">{item.title}</a>
      {item.excerpt ? <p className="small muted clamp">{plainExcerpt(item.excerpt)}</p> : null}
    </li>
  );
}

export function EvidenceList({ title, items }: { title: string; items: Evidence[] }) {
  const sorted = [...items].sort((a, b) => ORDER[a.kind] - ORDER[b.kind]);
  const rest = sorted.slice(FIRST);
  return (
    <section className="sources">
      <h2>{title}{items.length ? <span className="count num">{items.length}</span> : null}</h2>
      {items.length ? (
        <ul className="rows">{sorted.slice(0, FIRST).map((item) => <Row key={item.url} item={item} />)}</ul>
      ) : (
        <p className="muted" style={{ marginTop: 8 }}>Belum ada sumber yang bisa ditautkan.</p>
      )}
      {rest.length ? (
        <details className="more">
          <summary>Lihat {rest.length} sumber lain</summary>
          <ul className="rows">{rest.map((item) => <Row key={item.url} item={item} />)}</ul>
        </details>
      ) : null}
    </section>
  );
}
