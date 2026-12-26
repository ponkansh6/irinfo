import { useEffect, useId, useRef, useState } from "react";
import type { Row } from "@/lib/data/ma-comparison";
import s from "./panel.module.css";
const companyColors = new Map([
  ["ntt", "#2454de"],
  ["rakuten", "#a13e28"],
  ["kddi", "#007369"],
  ["softbank", "#7638a5"],
]);
const fallbackColors = ["#82580e", "#304563", "#a02c70", "#52641b"];
export const period = (i: number) =>
  Math.floor(2024 + i / 4) +
  "年" +
  ((i % 4) * 3 + 1) +
  "〜" +
  ((i % 4) * 3 + 3) +
  "月";
const dashes = ["", "9 3", "4 3", "12 3 2 3"];
const markers = [
  "M-4 0a4 4 0 1 0 8 0a4 4 0 1 0 -8 0",
  "M-4 -4h8v8h-8Z",
  "M0 -5L5 0L0 5L-5 0Z",
  "M0 -5L5 4H-5Z",
];

// Allocate styles against the full catalog, never the selection order.
export function styleRows(rows: Row[]) {
  const companies = [
    ...new Set([...companyColors.keys(), ...rows.map((r) => r.slug)]),
  ];
  const nextSeries = new Map<string, number>();
  return rows.map((row) => {
    const company = companies.indexOf(row.slug);
    const series = nextSeries.get(row.slug) ?? 0;
    nextSeries.set(row.slug, series + 1);
    // Rotate the first pattern by company so a single metric also works without color.
    const pattern = company + series;
    return {
      ...row,
      color:
        companyColors.get(row.slug) ??
        fallbackColors[(company - companyColors.size) % fallbackColors.length],
      dash: dashes[pattern % dashes.length],
      marker:
        markers[
          (pattern + Math.floor(series / dashes.length)) % markers.length
        ],
    };
  });
}
type StyledRow = ReturnType<typeof styleRows>[number];

export function Swatch({ row }: { row: StyledRow }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 38 14"
      width="38"
      height="14"
      style={{ verticalAlign: "middle" }}
    >
      <line
        x1="0"
        x2="38"
        y1="7"
        y2="7"
        stroke={row.color}
        strokeWidth="2.6"
        strokeDasharray={row.dash}
      />
      <path d={row.marker} fill={row.color} transform="translate(19 7)" />
    </svg>
  );
}
export type Mode = "index" | "value";
export function Chart({
  mode,
  rows,
  count,
  compact,
  current,
  select,
}: {
  mode: Mode;
  rows: StyledRow[];
  count: number;
  compact: boolean;
  current: number;
  select: (i: number) => void;
}) {
  const actual = mode === "value";
  const series = rows.map((row) => ({
    row,
    values: row.points.map((p) => p?.[mode] ?? null),
  }));
  const values = series.flatMap((s) => s.values).filter((v) => v !== null);
  const baseline = actual ? 0 : 100;
  const low = Math.min(baseline, ...values),
    high = Math.max(baseline, ...values);
  const step =
    Math.pow(10, Math.floor(Math.log10(Math.max(1, high - low)))) / 2;
  const min =
      actual && low === 0 ? 0 : Math.floor((low - 0.1 * step) / step) * step,
    max = Math.ceil((high + 0.1 * step) / step) * step;
  const guides = actual ? [0] : low < 0 ? [0, 100] : [100];
  const y = (v: number) => 24 + (240 * (max - v)) / (max - min);
  const intervals = actual ? 4 : 5;
  const ticks = Array.from(
    { length: intervals + 1 },
    (_, i) => min + (i * (max - min)) / intervals,
  ).filter((v) => guides.every((g) => Math.abs(v - g) > (max - min) / 12));
  const labels = [...ticks, ...guides].map((v) => ({
    v,
    text: (+v.toFixed(2)).toLocaleString("ja-JP"),
  }));
  const left = Math.max(
    compact ? 52 : 68,
    ...labels.map((l) => l.text.length * 9 + 16),
  );
  const plotWidth = compact ? 338 - left - 16 : Math.max(840, (count - 1) * 84);
  const interval = plotWidth / Math.max(1, count - 1);
  const x = (i: number) => left + i * interval;
  const title = actual ? "4期移動平均（百万円）" : "2024年1〜3月＝100";
  const viewport = useRef<HTMLDivElement>(null);
  const hintId = useId();
  const [overflow, setOverflow] = useState(false);
  useEffect(() => {
    const node = viewport.current;
    if (!node) return;
    const measure = () => setOverflow(node.scrollWidth > node.clientWidth);
    measure();
    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", measure);
      return () => window.removeEventListener("resize", measure);
    }
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    if (node.firstElementChild) observer.observe(node.firstElementChild);
    return () => observer.disconnect();
  }, [compact, plotWidth, left]);

  return (
    <>
      {overflow && <p id={hintId}>横にスクロールして他の期間を表示できます。</p>}
      <div
        ref={viewport}
        className={s.scroll}
        role={overflow ? "region" : undefined}
        aria-label={overflow ? "4期MA比較グラフ" : undefined}
        aria-describedby={overflow ? hintId : undefined}
        tabIndex={overflow ? 0 : undefined}
      >
        <svg
          role="img"
          viewBox={`0 0 ${compact ? 338 : plotWidth + left + 54} ${compact ? 306 : 326}`}
          style={
            compact
              ? { maxWidth: 500, marginInline: "auto" }
              : { minWidth: (plotWidth + left + 54) * 0.8 }
          }
          aria-label={
            (actual ? "4期MA実数（百万円） " : "4期MA指数 ") +
            rows.map((r) => r.name + r.label).join("、")
          }
        >
          <title>{title}</title>
          <desc>
            各期の{actual ? "実数" : "指数"}は下の全期間の表で確認できます。
          </desc>
          {labels.map(({ v, text }) => (
            <g key={v}>
              <line
                x1={left - 6}
                x2={left + plotWidth + 8}
                y1={y(v)}
                y2={y(v)}
                strokeWidth={v === 0 ? 1.6 : 1}
                stroke={guides.includes(v) ? "#53647b" : "#d4dce8"}
                strokeDasharray={!actual && v === 100 ? "5 4" : undefined}
              />
              <text x={left - 12} y={y(v) + 5} textAnchor="end">
                {text}
              </text>
            </g>
          ))}
          <line
            x1={x(current)}
            x2={x(current)}
            y1="12"
            y2="270"
            stroke="#899bb8"
          />
          {series.map(({ row: r, values }) => (
            <g key={r.id} fill={r.color}>
              <path
                d={values
                  .map((p, i) =>
                    p !== null
                      ? (values[i - 1] != null ? "L" : "M") + x(i) + " " + y(p)
                      : "",
                  )
                  .join(" ")}
                fill="none"
                stroke={r.color}
                strokeWidth="2.6"
                strokeDasharray={r.dash}
              />
              {values.map(
                (p, i) =>
                  p !== null && (
                    <path
                      key={i}
                      d={r.marker}
                      transform={`translate(${x(i)} ${y(p)}) scale(${i === current ? 1.5 : 1})`}
                      style={{ stroke: "white", strokeWidth: 1 }}
                    />
                  ),
              )}
            </g>
          ))}
          {Array.from({ length: count }, (_, i) => (
            <g key={i}>
              {compact ? (
                i % (4 * Math.ceil(count / 16)) === 0 && (
                  <text x={x(i)} y="292" textAnchor="middle">
                    {2024 + i / 4}
                  </text>
                )
              ) : (
                <>
                  <text x={x(i)} y="289" textAnchor="middle">
                    {period(i).split("年")[1]}
                  </text>
                  {i % 4 === 0 && (
                    <text x={x(i)} y="312" textAnchor="middle">
                      {2024 + i / 4}
                    </text>
                  )}
                </>
              )}
              <rect
                x={x(i) - interval / 2}
                width={interval}
                height="315"
                fill="transparent"
                onClick={() => select(i)}
                onPointerEnter={(event) => {
                  if (event.pointerType === "mouse") select(i);
                }}
              />
            </g>
          ))}
        </svg>
      </div>
    </>
  );
}
