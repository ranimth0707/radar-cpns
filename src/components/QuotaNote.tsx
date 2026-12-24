export type Quota = { remaining: number; limit: number; bonus?: number };

export function QuotaNote({ quota, unit }: { quota: Quota | null; unit: string }) {
  if (!quota) return null;
  return (
    <span className="small muted num">
      Sisa {quota.remaining} dari {quota.limit} {unit} hari ini{quota.bonus ? `, ditambah ${quota.bonus} kredit bonus` : ""}
    </span>
  );
}
