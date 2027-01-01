import {
  BarChart,
  Bar,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  LineChart,
  Line,
} from "recharts";
import { useTranslation } from "react-i18next";
import { useState } from "react";
import { sum, type Row } from "../../utils/core";
type Month = {
  id: string;
  label: string;
  value: number;
  count: number;
  invoice: number | null;
  bolt: number | null;
};
export default function Charts({
  months,
  rows,
  page,
  money,
  hidden,
  open,
}: {
  months: Month[];
  rows: Row[];
  page: string;
  money: (v: number) => string;
  hidden: boolean;
  open: (id: string) => void;
}) {
  const { t } = useTranslation();
  const [disabled, set] = useState<string[]>([]);
  const bolt = page === "bolt",
    invoice = page === "invoice",
    line = page === "stats";
  const keys = bolt
    ? ["bolt", "count"]
    : invoice
      ? ["invoice"]
      : ["invoice", "bolt"];
  const colors: Record<string, string> = {
    invoice: "#538fff",
    bolt: "#2dd39d",
    count: "#a987ff",
  };
  const parts = invoice
    ? Object.entries(Object.groupBy(rows, (r) => r.provider))
        .map(([name, r], i) => ({
          name,
          value: sum(r!),
          color: ["#538fff", "#2dd39d", "#a987ff", "#ffad62", "#ed79b7"][i % 5],
        }))
        .sort((a, b) => b.value - a.value)
    : ["invoice", "bolt"].map((k) => ({
        name: t(k),
        color: colors[k],
        value: sum(rows.filter((r) => r.type === k)),
      }));
  const total = sum(rows),
    pct = total ? (100 * parts[0]?.value) / total : 0;
  const Chart = line ? LineChart : BarChart;
  return (
    <div className="charts">
      <article>
        <div className="heading">
          <h2>{t("chart")}</h2>
          <div className="legend">
            {keys.map((k) => (
              <button
                key={k}
                className={disabled.includes(k) ? "opacity-40" : ""}
                onClick={() =>
                  set(
                    disabled.includes(k)
                      ? disabled.filter((v) => v !== k)
                      : [...disabled, k],
                  )
                }
              >
                <i style={{ background: colors[k] }} />
                {t(k)}
              </button>
            ))}
          </div>
        </div>
        <ResponsiveContainer width="100%" height={248}>
          <Chart
            data={months}
            margin={{ top: 12, right: 4, bottom: 0, left: -8 }}
            onClick={(state) => {
              const m = months[Number(state.activeTooltipIndex)];
              if (m?.count) open(m.id);
            }}
          >
            <CartesianGrid
              vertical={false}
              stroke="#2b3143"
              strokeDasharray="4 4"
            />
            <XAxis
              interval={0}
              angle={window.innerWidth < 900 ? -55 : 0}
              height={window.innerWidth < 900 ? 52 : 32}
              textAnchor={window.innerWidth < 900 ? "end" : "middle"}
              dataKey="label"
              axisLine={false}
              tickLine={false}
              tickMargin={10}
              stroke="#949eb7"
              fontSize={12}
            />
            <YAxis
              tickFormatter={(v) => (hidden ? "" : String(v / 100))}
              axisLine={false}
              tickLine={false}
              stroke="#949eb7"
              fontSize={12}
            />
            {bolt && (
              <YAxis
                yAxisId="right"
                orientation="right"
                width={28}
                axisLine={false}
                tickLine={false}
                stroke="#949eb7"
                fontSize={12}
              />
            )}
            <Tooltip
              cursor={{ fill: "#ffffff08" }}
              contentStyle={{
                background: "#101421",
                border: "1px solid #343952",
                borderRadius: 12,
              }}
              formatter={(v, k) => [
                k === "count" ? v : money(Number(v)),
                t(String(k)),
              ]}
            />
            {keys.map((k, i) =>
              line ? (
                <Line
                  key={k}
                  type="monotone"
                  dataKey={k}
                  stroke={colors[k]}
                  strokeWidth={3}
                  hide={disabled.includes(k)}
                />
              ) : (
                <Bar
                  key={k}
                  dataKey={k}
                  hide={disabled.includes(k)}
                  yAxisId={k === "count" ? "right" : 0}
                  stackId={bolt ? k : "cost"}
                  maxBarSize={34}
                  fill={colors[k]}
                  radius={
                    i === keys.length - 1 || disabled.includes("bolt")
                      ? [5, 5, 0, 0]
                      : 0
                  }
                  cursor="pointer"
                />
              ),
            )}
          </Chart>
        </ResponsiveContainer>
      </article>
      <article>
        <h2>{t(invoice ? "vendors" : bolt ? "rides" : "split")}</h2>
        {invoice ? (
          <div className="vendors">
            {parts.map((p) => (
              <div key={p.name}>
                <span>{p.name}</span>
                <span>{money(p.value)}</span>
                <progress
                  className="progress progress-primary"
                  value={p.value}
                  max={total || 1}
                />
              </div>
            ))}
          </div>
        ) : (
          <>
            <div
              className="ring"
              style={{
                background: !total
                  ? "#31384c"
                  : bolt
                    ? "#2dd39d"
                    : "conic-gradient(#538fff 0 " +
                      pct +
                      "%, #171c2b " +
                      pct +
                      "% " +
                      (pct + 0.65) +
                      "%, #2dd39d 0 99.35%, #171c2b 0)",
              }}
            >
              <div>
                <p>{t("sum")}</p>
                <strong>{bolt ? rows.length : money(total)}</strong>
              </div>
            </div>
            {parts
              .filter((p) => !bolt || p.name === "Bolt")
              .map((p) => (
                <div className="part" key={p.name}>
                  <i style={{ background: p.color }} />
                  {p.name}
                  <span>{money(p.value)}</span>
                  <em>
                    {total ? Math.round((p.value / total) * 100) + "%" : ""}
                  </em>
                </div>
              ))}
          </>
        )}
      </article>
    </div>
  );
}
