import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {
  schema,
  filter,
  sum,
  duplicates,
  previous,
} from "../src/utils/core.ts";
const normalize = new Function(
  "$input",
  fs.readFileSync("n8n/normalize.js", "utf8"),
);
const parse = (...items) =>
  schema.parse(
    normalize({ all: () => items.map((json) => ({ json })) })[0].json,
  ).transactions;
const inv = {
  issue_date: "2026-01-02",
  seller_name: "Tauron",
  doc_number: "1",
  amount_due: 0,
  total_gross: "250,50",
  iban: "private",
};
test("Google Sheets to PLN grosz", () => {
  const rows = parse(
    {},
    inv,
    { ride_date: "22.12.2026", distance_km: "8,5", total_gross: "24.90" },
    { ...inv, issue_date: "2027-01-01" },
  );
  assert.equal(sum(filter(rows, "2026-01-01", "2026-12-31")), 27540);
  assert.equal(rows[1].distanceKm, 8.5);
  assert.equal(rows[0].category, "electricity");
  assert(!JSON.stringify(rows).includes("private"));
});
test("repeat retained", () => {
  const r = parse(inv, inv);
  assert.equal(duplicates(r).size, 1);
  assert.equal(sum(r), 50100);
});
test("invalid inputs", () => {
  for (const r of [
    { currency: "EUR" },
    { total_gross: "" },
    { issue_date: "2026-02-31" },
  ])
    assert.throws(() => parse({ ...inv, ...r }));
});
test("closed months only", () => {
  assert.equal(previous("2026-04-01", "2026-04-15", "2026-04-15"), undefined);
  assert.deepEqual(previous("2026-03-01", "2026-03-31", "2026-04-01"), [
    "2026-02-01",
    "2026-02-28",
  ]);
});
