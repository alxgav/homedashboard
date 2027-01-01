import { useTranslation } from "react-i18next";
import { useState } from "react";
import { CarFront, ReceiptText, ArrowDownUp, Download } from "lucide-react";
import type { Row } from "../utils/core";
export default function Table({
  rows,
  money,
  recent,
  hidden,
  dupes,
}: {
  rows: Row[];
  money: (v: number) => string;
  recent: boolean;
  hidden: boolean;
  dupes: Set<string>;
}) {
  const { t } = useTranslation();
  const [q, Q] = useState(""),
    [type, K] = useState(""),
    [sort, S] = useState("date"),
    [dir, R] = useState(-1);
  const columns = ["date", "provider", "type", "category", "amount"];
  const fields = (r: Row) => [
    r.date.split("-").reverse().join("."),
    r.provider,
    t(r.type),
    r.type === "bolt"
      ? r.distanceKm != null
        ? r.distanceKm + " " + t("km")
        : t("ride")
      : t(r.category || "other"),
    money(r.amount),
  ];
  const list = rows
    .filter(
      (r) =>
        (!type || r.type === type) &&
        [...fields(r), r.reference]
          .join(" ")
          .toLowerCase()
          .includes(q.toLowerCase()),
    )
    .sort(
      (a, b) =>
        dir *
        (sort === "amount"
          ? a.amount - b.amount
          : sort === "date"
            ? a.date.localeCompare(b.date)
            : fields(a)[columns.indexOf(sort)].localeCompare(
                fields(b)[columns.indexOf(sort)],
              )),
    )
    .slice(0, recent ? 10 : undefined);
  function csv() {
    const lines = [
      columns.map((k) => t(k)),
      ...list.map((r) => [
        ...fields(r).slice(0, -1),
        (r.amount / 100).toFixed(2).replace(".", ","),
      ]),
    ];
    const data = lines
      .map((row) =>
        row
          .map(
            (v) =>
              '"' +
              (/^[\s]*[=+@-]/.test(v) ? "'" : "") +
              v.replaceAll('"', '""') +
              '"',
          )
          .join(";"),
      )
      .join("\r\n");
    const link = document.createElement("a");
    link.download = "HomeFinance.csv";
    link.href = URL.createObjectURL(
      new Blob(["\ufeff", data], { type: "text/csv" }),
    );
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }
  return (
    <>
      {!recent && (
        <div className="filters">
          <input
            className="input"
            placeholder={t("search")}
            value={q}
            onChange={(e) => Q(e.target.value)}
          />
          <select
            className="select"
            value={type}
            onChange={(e) => K(e.target.value)}
          >
            {["", "invoice", "bolt"].map((k) => (
              <option key={k} value={k}>
                {t(k || "any")}
              </option>
            ))}
          </select>
          <button
            className="btn"
            disabled={hidden || !list.length}
            onClick={csv}
          >
            <Download /> CSV
          </button>
        </div>
      )}
      {!list.length ? (
        <p>{t("empty")}</p>
      ) : (
        <table className="ops">
          <thead>
            <tr>
              {columns.map((k) => (
                <th key={k}>
                  <button
                    onClick={() => {
                      R(sort === k ? -dir : -1);
                      S(k);
                    }}
                  >
                    {t(k)}
                    {!recent && <ArrowDownUp />}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {list.map((r) => (
              <tr key={r.id}>
                {fields(r).map((v, i) => (
                  <td key={i}>
                    {i === 1 ? (
                      <div className={"provider " + r.type}>
                        <b>
                          {r.type === "bolt" ? <CarFront /> : <ReceiptText />}
                        </b>
                        {v}
                        {dupes.has(r.id) && <span title={t("repeat")}>⚠</span>}
                      </div>
                    ) : i === 2 ? (
                      <span className={"badge " + r.type}>{v}</span>
                    ) : (
                      v
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}
