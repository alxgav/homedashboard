import { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import {
  LayoutDashboard,
  ReceiptText,
  CarFront,
  ChartNoAxesCombined,
  Settings,
  PanelLeftClose,
  CalendarDays,
  RefreshCw,
  Eye,
  EyeOff,
  Wallet,
  ChartColumn,
  ArrowRight,
  ChevronDown,
  House,
  Globe,
  ArrowUpRight,
  ArrowDownRight,
  X,
  Database,
} from "lucide-react";
import {
  eachMonthOfInterval,
  parseISO,
  endOfMonth,
  subMonths,
  format,
} from "date-fns";
import { mock, read } from "./api/data";
import {
  now,
  year,
  iso,
  period,
  previous,
  sum,
  filter,
  duplicates,
} from "./utils/core";
import Charts from "./components/charts/Charts";
import Table from "./components/Table";
const nav = [
  ["home", LayoutDashboard],
  ["invoice", ReceiptText],
  ["bolt", CarFront],
  ["stats", ChartNoAxesCombined],
  ["settings", Settings],
] as const;
const years = Array.from({ length: year - 2025 }, (_, i) => String(year - i));
const palette = ["#a48aff", "#599eff", "#32d6a0", "#f8ae57"];
export default function App() {
  const { t, i18n } = useTranslation(),
    lang = i18n.language;
  const page = useLocation().pathname.slice(1) || "home";
  const [prefs, set] = useState<Record<string, string>>(() => ({
    default: mock ? "2026" : "latest",
    interval: "15",
    ...JSON.parse(localStorage.hf || "{}"),
  }));
  function save(k: string, v: string) {
    const p = { ...prefs, [k]: v };
    localStorage.hf = JSON.stringify(p);
    set(p);
  }
  const [choice, select] = useState(prefs.default),
    [from, F] = useState("2026-01-01"),
    [to, T] = useState(now),
    [detail, D] = useState("");
  useEffect(() => {
    D("");
    window.scrollTo(0, 0);
  }, [page, choice, from, to]);
  const { data, isFetching, refetch, isError } = useQuery({
    queryKey: ["transactions"],
    queryFn: read,
    refetchInterval: +prefs.interval * 60000 || false,
    retry: 1,
    networkMode: "always",
  });
  const all = data?.rows || [],
    offline = isError || data?.offline;
  const key = choice === "latest" ? years.find(y => all.some(r=>r.date.startsWith(y))) || String(year) : choice;
  const hidden = prefs.hide === "1",
    small = prefs.collapse === "1";
  const money = (v: number) =>
    hidden
      ? "••••"
      : (Math.round(v) / 100).toLocaleString(lang, {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        }) + " zł";
  const [a, b] = period(key === "year" ? String(year) : key, from, to);
  const valid = a >= "2026-01-01" && a <= b && b <= year + "-12-31";
  const single = page === "invoice" || page === "bolt";
  const source = single ? all.filter((r) => r.type === page) : all;
  const rows = valid ? filter(source, a, b) : [],
    total = sum(rows);
  const months = valid
    ? eachMonthOfInterval({ start: parseISO(a), end: parseISO(b) }).map((d) => {
        const id = iso(d).slice(0, 7),
          r = rows.filter((x) => x.date.startsWith(id)),
          invoice = sum(r.filter((x) => x.type === "invoice")),
          bolt = sum(r) - invoice;
        const label = d
          .toLocaleString(lang, { month: "short" })
          .replace(".", "");
        return {
          id,
          label:
            label[0].toUpperCase() +
            label.slice(1) +
            (a.slice(0, 4) !== b.slice(0, 4) ? " " + id.slice(2, 4) : ""),
          invoice: invoice || null,
          bolt: bolt || null,
          value: sum(r),
          count: r.length,
          end: iso(endOfMonth(d)),
        };
      })
    : [];
  const elapsed = months.filter((m) => m.id + "-01" <= now),
    closed = months.filter(
      (m) => m.end < now && m.end <= b && m.id + "-01" >= a,
    );
  const prev = valid && previous(a, b),
    old = prev ? filter(source, prev[0], prev[1]) : [];
  function delta(v: number, p: number) {
    return p && !hidden ? (
      <small className={v > p ? "red" : "green"}>
        {v > p ? <ArrowUpRight /> : v < p ? <ArrowDownRight /> : null}
        {Math.abs((100 * (v - p)) / p)
          .toFixed(1)
          .replace(".", ",")}
        %
      </small>
    ) : null;
  }
  const amounts = (r: typeof rows, n: number) =>
    n === 0
      ? sum(r)
      : n === 3
        ? sum(r) / Math.max(1, elapsed.length)
        : sum(r.filter((x) => x.type === (n === 1 ? "invoice" : "bolt")));
  const km = rows.reduce((s, r) => s + (r.distanceKm || 0), 0),
    measured = rows.filter((r) => r.distanceKm != null);
  const sorted = [...closed].sort((x, y) => x.value - y.value);
  const stats = page === "stats";
  const metrics: [string, string][] = stats
    ? [
        ["total", money(total)],
        ["low", sorted[0]?.label || "—"],
        ["high", sorted.at(-1)?.label || "—"],
        [
          "forecast",
          closed.length && a.slice(0, 4) === String(year) && a.endsWith("01-01")
            ? money(
                (12 * closed.reduce((s, m) => s + m.value, 0)) / closed.length,
              )
            : "—",
        ],
      ]
    : single
      ? [
          ["total", money(total)],
          ["count", String(rows.length)],
          ["avg", money(total / (rows.length || 1))],
          ["max", money(Math.max(0, ...rows.map((r) => r.amount)))],
        ]
      : ["total", "invoice", "bolt", "average"].map((k, i) => [
          k,
          money(amounts(rows, i)),
        ]);
  const options = (settings = false) => (
    <>
      {[
        ...(settings ? ["latest"] : []),
        "today",
        "month",
        "prev",
        "year",
        ...years,
        ...(settings ? [] : ["custom"]),
      ].map((k) => (
        <option key={k} value={k}>
          {t(k)}
        </option>
      ))}
    </>
  );
  const language = (
    <label className="control">
      <Globe />
      <select
        aria-label={t("language")}
        value={lang}
        onChange={(e) => {
          localStorage.lang = e.target.value;
          i18n.changeLanguage(e.target.value);
        }}
      >
        <option value="ru">RU</option>
        <option value="pl">PL</option>
      </select>
      <ChevronDown />
    </label>
  );
  const status = offline ? "offline" : mock ? "demo" : "online";
  const toggle = (k: string) => (
    <input
      type="checkbox"
      className="toggle toggle-primary"
      checked={prefs[k] === "1"}
      onChange={(e) => save(k, e.target.checked ? "1" : "0")}
    />
  );
  const table = (recent = false) => (
    <Table
      key={page + key + detail + recent}
      rows={detail ? rows.filter((r) => r.date.startsWith(detail)) : rows}
      recent={recent}
      money={money}
      hidden={hidden}
      dupes={duplicates(all)}
    />
  );
  const dup = duplicates(all);
  return (
    <div className={small ? "mini" : ""}>
      <aside>
        <div className="brand">
          <b>
            <House />
          </b>
          <span>HomeFinance</span>
        </div>
        <nav>
          {nav.map(([k, I]) => (
            <Link
              title={t(k)}
              key={k}
              to={"/" + k}
              className={page === k ? "active" : ""}
            >
              <I />
              <span>{t(k)}</span>
            </Link>
          ))}
        </nav>
        <footer>
          <div>
            <Database />
            <span>{t(status)}</span>
          </div>
          <button
            onClick={() => save("collapse", small ? "0" : "1")}
            title={t("collapse")}
          >
            <PanelLeftClose />
            <span>{t("collapse")}</span>
          </button>
        </footer>
      </aside>
      <main>
        <header>
          <section>
            <h1>{t(page)}</h1>
            <p>
              <i className={offline ? "warn" : ""} />
              {t(status)} · {t("updated")}{" "}
              {data
                ? new Date(data.time).toLocaleString(
                    lang,
                    offline ? {} : { hour: "2-digit", minute: "2-digit" },
                  )
                : "…"}
            </p>
          </section>
          <div className="tools">
            {page !== "settings" && (
              <label className="control">
                <CalendarDays />
                <select
                  aria-label={t("period")}
                  value={key}
                  onChange={(e) => select(e.target.value)}
                >
                  {options()}
                </select>
                <ChevronDown />
              </label>
            )}
            <button
              title={t("refresh")}
              className="control"
              onClick={() => refetch()}
            >
              <RefreshCw className={isFetching ? "animate-spin" : ""} />
            </button>
            <button
              title={t("hide")}
              className="control"
              onClick={() => save("hide", hidden ? "0" : "1")}
            >
              {hidden ? <EyeOff /> : <Eye />}
            </button>
            {language}
          </div>
        </header>
        {page === "settings" ? (
          <article className="settings">
            <h2>{t(page)}</h2>
            <div>
              {t("language")}
              {language}
            </div>
            <div>
              {t("period")}
              <select
                className="select"
                value={prefs.default}
                onChange={(e) => {
                  save("default", e.target.value);
                  select(e.target.value);
                }}
              >
                {options(true)}
              </select>
            </div>
            <div>
              {t("auto")}
              <select
                className="select"
                value={prefs.interval}
                onChange={(e) => save("interval", e.target.value)}
              >
                {[0, 5, 15, 30, 60].map((n) => (
                  <option key={n} value={n}>
                    {n || t("off")}
                  </option>
                ))}
              </select>
            </div>
            {["hide", "collapse"].map((k) => (
              <div key={k}>
                {t(k)}
                {toggle(k)}
              </div>
            ))}
            <div>
              n8n<span>{t(status)}</span>
            </div>
          </article>
        ) : (
          <>
            {key === "custom" && (
              <div className="tools mb-5">
                <input
                  className="input"
                  type="date"
                  min="2026-01-01"
                  max={now}
                  value={from}
                  onChange={(e) => F(e.target.value)}
                />
                —
                <input
                  className="input"
                  type="date"
                  min={from}
                  max={now}
                  value={to}
                  onChange={(e) => T(e.target.value)}
                />
              </div>
            )}
            {!valid ? (
              t("invalid")
            ) : !data ? (
              isError ? (
                t("offline")
              ) : (
                <div className="skeleton h-64" />
              )
            ) : (
              <>
                {rows.some((r) => dup.has(r.id)) && (
                  <p className="text-orange-300 mb-4">
                    {t("repeat")} · {rows.filter((r) => dup.has(r.id)).length}
                  </p>
                )}
                {page !== "all" && (
                  <>
                    <div className="metrics">
                      {metrics.map(([k, v], i) => {
                        const Icon = [
                            Wallet,
                            ReceiptText,
                            CarFront,
                            ChartColumn,
                          ][i],
                          color = palette[i];
                        const values = elapsed.map((m) =>
                          single || stats || !i || i === 3
                            ? m.value
                            : (i === 1 ? m.invoice : m.bolt) || 0,
                        );
                        const points = values
                          .map(
                            (n, j) =>
                              (j * 100) / (values.length - 1) +
                              "," +
                              (34 - (30 * n) / (Math.max(...values) || 1)),
                          )
                          .join(" ");
                        return (
                          <article key={k}>
                            <div className="flex items-center gap-3">
                              <b style={{ color, background: color + "20" }}>
                                <Icon />
                              </b>
                              {t(k)}
                            </div>
                            <strong>{v}</strong>
                            <div className="trend">
                              {prev &&
                                (!i || (!single && !stats)) &&
                                delta(amounts(rows, i), amounts(old, i))}
                              {!hidden && values.length > 1 && (
                                <svg
                                  viewBox="0 0 100 40"
                                  width="92"
                                  height="38"
                                >
                                  <defs>
                                    <linearGradient id={"g" + i} x2="0" y2="1">
                                      <stop
                                        stopColor={color}
                                        stopOpacity=".32"
                                      />
                                      <stop
                                        offset="100%"
                                        stopColor={color}
                                        stopOpacity="0"
                                      />
                                    </linearGradient>
                                  </defs>
                                  <polygon
                                    points={"0,40 " + points + " 100,40"}
                                    fill={"url(#g" + i + ")"}
                                  />
                                  <polyline
                                    points={points}
                                    fill="none"
                                    stroke={color}
                                    strokeLinejoin="round"
                                    strokeWidth="2.2"
                                  />
                                </svg>
                              )}
                            </div>
                          </article>
                        );
                      })}
                    </div>
                    {page === "bolt" && (
                      <article className="flex flex-wrap justify-around gap-4">
                        {t("distance")} · {km.toFixed(1)} {t("km")}　
                        {t("avgKm")} ·{" "}
                        {measured.length
                          ? (km / measured.length).toFixed(1)
                          : "—"}{" "}
                        {t("km")}　{t("perKm")} ·{" "}
                        {km ? money(sum(measured) / km) : "—"}
                      </article>
                    )}
                    <Charts
                      {...{ months, rows, page, money, hidden }}
                      open={D}
                    />
                  </>
                )}
                {stats ? (
                  <article>
                    <h2>{t("stats")}</h2>
                    <p>{t("closed")}</p>
                    <table>
                      <thead>
                        <tr>
                          {["period", "total", "compare", "annual"].map((k) => (
                            <th key={k}>{t(k)}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {closed.map((m) => {
                          const prior = (n: number) =>
                            sum(
                              all.filter((r) =>
                                r.date.startsWith(
                                  iso(
                                    subMonths(parseISO(m.id + "-01"), n),
                                  ).slice(0, 7),
                                ),
                              ),
                            );
                          return (
                            <tr key={m.id}>
                              <td>{m.id}</td>
                              <td>{m.value ? money(m.value) : ""}</td>
                              <td>{delta(m.value, prior(1))}</td>
                              <td>{delta(m.value, prior(12))}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </article>
                ) : (
                  <article>
                    <div className="heading">
                      <h2>{t(page === "home" ? "recent" : "all")}</h2>
                      {page === "home" && (
                        <Link to="/all">
                          {t("more")} <ArrowRight />
                        </Link>
                      )}
                    </div>
                    {table(page === "home")}
                  </article>
                )}
                {detail && (
                  <dialog
                    className="modal modal-open"
                    onKeyDown={(e) => {
                      if (e.key === "Escape") D("");
                    }}
                  >
                    <article className="modal-box max-w-5xl">
                      <div className="heading">
                        <h2>
                          {t("detail")} · {detail}
                        </h2>
                        <button
                          autoFocus
                          title={t("close")}
                          onClick={() => D("")}
                        >
                          <X />
                        </button>
                      </div>
                      {table()}
                    </article>
                  </dialog>
                )}
              </>
            )}
          </>
        )}
      </main>
    </div>
  );
}
