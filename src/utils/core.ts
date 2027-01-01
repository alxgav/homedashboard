import { z } from "zod";
import {
  format,
  parseISO,
  endOfMonth,
  startOfMonth,
  subMonths,
  differenceInCalendarMonths,
} from "date-fns";
export const schema = z.object({
  currency: z.literal("PLN"),
  transactions: z.array(
    z.object({
      id: z.string(),
      date: z.iso.date(),
      type: z.enum(["invoice", "bolt"]),
      provider: z.string(),
      category: z.string().optional(),
      reference: z.string().optional(),
      distanceKm: z.number().nonnegative().nullish(),
      amount: z.number().transform((n) => Math.round(n * 100)),
    }),
  ),
});
export type Row = z.infer<typeof schema>["transactions"][number];
export const iso = (d: Date) => format(d, "yyyy-MM-dd");
export const now = iso(new Date()),
  year = +now.slice(0, 4);
export function period(key: string, from: string, to: string) {
  const d = parseISO(now);
  if (key === "custom") return [from, to];
  if (key === "today") return [now, now];
  if (key === "month") return [now.slice(0, 7) + "-01", now];
  if (key === "prev") key = iso(subMonths(d, 1)).slice(0, 7);
  return key.length === 4
    ? [key + "-01-01", key + "-12-31"]
    : [key + "-01", iso(endOfMonth(parseISO(key + "-01")))];
}
export function previous(a: string, b: string, today = now) {
  if (b >= today || a > b) return;
  const d = parseISO(a);
  if (a.endsWith("-01") && iso(endOfMonth(parseISO(b))) === b) {
    const n = differenceInCalendarMonths(parseISO(b), d) + 1;
    return [
      iso(startOfMonth(subMonths(d, n))),
      iso(endOfMonth(subMonths(d, 1))),
    ];
  }
}
export const sum = (rows: Row[]) => rows.reduce((s, r) => s + r.amount, 0);
export const filter = (rows: Row[], a: string, b: string) =>
  rows.filter((r) => r.date >= a && r.date <= b);
export function duplicates(rows: Row[]) {
  const seen = new Set(),
    dupes = new Set<string>();
  for (const r of rows) {
    if (!r.reference) continue;
    const k = [
      r.type,
      r.provider.trim().toLowerCase(),
      r.reference,
      r.type === "bolt" ? r.date + r.amount : "",
    ].join("|");
    if (seen.has(k)) dupes.add(r.id);
    seen.add(k);
  }
  return dupes;
}
