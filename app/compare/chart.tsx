import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import {
  annualComparisonLabels,
  comparisonUnits,
  formatComparisonTick,
  isRatioKey,
  type AnnualComparisonKey,
} from "@/lib/data/comparison-metric-definitions";
import type { Row } from "@/lib/data/ma-comparison";
import { useAxisTransition } from "@/components/metric-chart/use-axis-transition";
import { formatCompactTick, getAxisWithinBounds } from "@/components/metric-chart/quarterly-axis";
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
type Decoration = { color: string; dash: string; marker: string };
type Styled<T> = T & Decoration;

const mobileQuery = "(max-width: 760px)";
function subscribe(listener: () => void) {
  const media = window.matchMedia?.(mobileQuery);
  media?.addEventListener("change", listener);
  return () => media?.removeEventListener("change", listener);
}
export function useCompact() {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia?.(mobileQuery).matches ?? false,
    () => false,
  );
}

export function styleRows<T extends { slug: string }>(rows: T[]): Styled<T>[] {
  const companies = [
    ...new Set([...companyColors.keys(), ...rows.map((r) => r.slug)]),
  ];
  const nextSeries = new Map<string, number>();
  return rows.map((row) => {
    const company = companies.indexOf(row.slug);
    const series = nextSeries.get(row.slug) ?? 0;
    nextSeries.set(row.slug, series + 1);
    const pattern = company + series;
    return {
      ...row,
      color:
        companyColors.get(row.slug) ??
        fallbackColors[(company - companyColors.size) % fallbackColors.length],
      dash: dashes[pattern % dashes.length],
      marker:
        markers[(pattern + Math.floor(pattern / dashes.length)) % markers.length],
    };
  });
}
type StyledRow = Styled<Row>;

export function Swatch({ row }: { row: Decoration }) {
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

type PlotSeries = Decoration & { id: string; values: (number | null)[] };
type AxisText = { text: string; y: number; anchor: "start" | "middle" | "end" };
type PlotProps = {
  series: PlotSeries[];
  actual: boolean;
  percent?: boolean;
  guides: number[];
  count: number;
  compact: boolean;
  current: number;
  select: (i: number) => void;
  title: string;
  ariaLabel: string;
  desc: string;
  regionLabel: string;
  labelAt: (i: number) => AxisText[];
  axisTransitionKey?: string;
  tickFormat?: (value: number) => string;
};

function plotBounds(values: number[], actual: boolean, percent: boolean) {
  const baseline = actual || percent ? 0 : 100;
  const low = values.length ? Math.min(baseline, ...values) : baseline - 1;
  const high = values.length ? Math.max(baseline, ...values) : baseline + 1;
  const step = Math.pow(10, Math.floor(Math.log10(Math.max(1, high - low)))) / 2;
  const min = actual && low === 0 ? 0 : Math.floor((low - 0.1 * step) / step) * step;
  const max = Math.ceil((high + 0.1 * step) / step) * step;
  return { min, max, baseline };
}

function Plot(props: PlotProps) {
  const values = props.series.flatMap((s) => s.values).filter((v): v is number => v !== null);
  const { min, max, baseline } = plotBounds(values, props.actual, props.percent ?? false);
  if (props.axisTransitionKey) {
    return <AnimatedPlot {...props} min={min} max={max} baseline={baseline} />;
  }

  const intervals = props.actual ? 4 : 5;
  const ticks = Array.from(
    { length: intervals + 1 },
    (_, i) => min + (i * (max - min)) / intervals,
  );
  return <PlotView {...props} min={min} max={max} baseline={baseline} ticks={ticks} />;
}

type BoundedPlotProps = PlotProps & { min: number; max: number; baseline: number };

function AnimatedPlot(props: BoundedPlotProps) {
  const target = getAxisWithinBounds(props.min, props.max);
  const { axis } = useAxisTransition(target, props.axisTransitionKey!, true);
  return (
    <PlotView
      {...props}
      min={axis.lowerBound}
      max={axis.upperBound}
      ticks={axis.ticks}
      targetTicks={target.ticks}
    />
  );
}

function PlotView({
  series,
  actual,
  percent = false,
  guides,
  count,
  compact,
  current,
  select,
  title,
  ariaLabel,
  desc,
  regionLabel,
  labelAt,
  tickFormat,
  min,
  max,
  baseline,
  ticks,
  targetTicks,
  axisTransitionKey,
}: BoundedPlotProps & { ticks: readonly number[]; targetTicks?: readonly number[] }) {
  const y = (v: number) => 24 + (240 * (max - v)) / ((max - min) || 1);
  const formatTickValue = tickFormat ?? ((v: number) => {
    if (percent) return `${+v.toFixed(2)}%`;
    // MA ticks can fall between hundredths of a trillion (e.g. 2.625兆).
    if (compact && actual) return formatCompactTick(v, 4);
    return (+v.toFixed(2)).toLocaleString("ja-JP");
  });
  const spacing = (max - min) / 12;
  const visibleGuides = axisTransitionKey
    ? guides.filter((g) => g >= min && g <= max && (g === baseline || Math.abs(g - baseline) > spacing))
    : guides;
  const labels = [
    ...ticks.filter((v) => visibleGuides.every((g) => Math.abs(v - g) > spacing)),
    ...visibleGuides,
  ].map((v) => ({ v, text: formatTickValue(v) }));
  // Size the gutter once per metric so intermediate ticks don't move the years sideways.
  const layoutLabels = compact && targetTicks
    ? [...targetTicks, ...guides].map(formatTickValue)
    : labels.map(({ text }) => text);
  const longestTick = Math.max(0, ...layoutLabels.map((text) => text.length));
  const mobileLeft = Math.min(56, Math.max(32, 16 + longestTick * 8));
  const desktopLeft = axisTransitionKey ? 92 : Math.max(68, longestTick * 9 + 16);
  const left = compact ? mobileLeft : desktopLeft;
  const plotWidth = compact ? 338 - left - 10 : Math.max(840, (count - 1) * 84);
  const interval = plotWidth / Math.max(1, count - 1);
  const x = (i: number) => left + i * interval;
  const clipId = useId().replace(/[^a-zA-Z0-9_-]/g, "");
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
  }, [compact, plotWidth, left, count]);

  return (
    <>
      {overflow && <p id={hintId}>横にスクロールして他の期間を表示できます。</p>}
      <div
        ref={viewport}
        className={`${s.scroll} ${s.plotViewport}`}
        role={overflow ? "region" : undefined}
        aria-label={overflow ? regionLabel : undefined}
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
          aria-label={ariaLabel}
        >
          <title>{title}</title>
          <desc>{desc}</desc>
          <defs>
            <clipPath id={clipId}>
              <rect x={left - 8} y={12} width={plotWidth + 16} height={258} />
            </clipPath>
          </defs>
          {labels.map(({ v, text }) => (
            <g key={v}>
              <line
                x1={left - 6}
                x2={left + plotWidth + 8}
                y1={y(v)}
                y2={y(v)}
                strokeWidth={v === 0 ? 1.6 : 1}
                stroke={guides.includes(v) ? "#53647b" : "#d4dce8"}
                strokeDasharray={!actual && v === baseline ? "5 4" : undefined}
              />
              <text
                x={left - (compact ? 10 : 12)}
                y={y(v) + (compact ? 4 : 5)}
                fontSize={compact ? 12 : undefined}
                textLength={compact && (text.length >= 6 || text.length > longestTick) ? left - 12 : undefined}
                lengthAdjust="spacingAndGlyphs"
                textAnchor="end"
              >
                {text}
              </text>
            </g>
          ))}
          <line x1={x(current)} x2={x(current)} y1="12" y2="270" stroke="#899bb8" />
          <g clipPath={`url(#${clipId})`}>
          {series.map((r) => (
            <g key={r.id} fill={r.color}>
              <path
                d={r.values
                  .map((p, i) =>
                    p !== null
                      ? (r.values[i - 1] != null ? "L" : "M") + x(i) + " " + y(p)
                      : "",
                  )
                  .join(" ")}
                fill="none"
                stroke={r.color}
                strokeWidth="2.6"
                strokeDasharray={r.dash}
              />
              {r.values.map(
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
          </g>
          {Array.from({ length: count }, (_, i) => (
            <g key={i}>
              {labelAt(i).map(({ text, y: ty, anchor }, k) => (
                <text key={k} x={x(i)} y={ty} textAnchor={anchor}>
                  {text}
                </text>
              ))}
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
  const metricKey = rows[0]?.key ?? "operatingRevenue";
  const unit = comparisonUnits[metricKey as keyof typeof comparisonUnits] ?? "百万円";
  const series = rows.map((row) => ({
    ...row,
    values: row.points.map((p) => p?.[mode] ?? null),
  }));
  const low = Math.min(actual ? 0 : 100, ...series.flatMap((s) => s.values).filter((v) => v !== null));
  const guides = actual ? [0] : low < 0 ? [0, 100] : [100];
  return (
    <Plot
      series={series}
      actual={actual}
      guides={guides}
      count={count}
      compact={compact}
      current={current}
      select={select}
      title={actual ? `4期移動平均（${unit}）` : "2024年1〜3月＝100"}
      ariaLabel={
        (actual ? `4期MA実数（${unit}） ` : "4期MA指数 ") +
        rows.map((r) => r.name + r.label).join("、")
      }
      desc={`各期の${actual ? "実数" : "指数"}は下の全期間の表で確認できます。`}
      tickFormat={actual && isRatioKey(metricKey) ? (value) => formatComparisonTick(metricKey, value) : undefined}
      regionLabel="4期MA比較グラフ"
      labelAt={(i) =>
        compact
          ? i % (4 * Math.ceil(count / 16)) === 0
            ? [{ text: String(2024 + i / 4), y: 292, anchor: i === count - 1 ? "end" : "middle" }]
            : []
          : i % 4 === 0
            ? [
                { text: period(i).split("年")[1], y: 289, anchor: "middle" },
                { text: String(2024 + i / 4), y: 312, anchor: "middle" },
              ]
            : [{ text: period(i).split("年")[1], y: 289, anchor: "middle" }]
      }
    />
  );
}

export function AnnualChart({
  mode,
  rows,
  years,
  compact,
  current,
  select,
  baseYear,
  metric = "personnel",
}: {
  mode: "value" | "index";
  rows: Styled<{ id: string; name: string; points: { value: number | null; index: number | null }[] }>[];
  years: number[];
  compact: boolean;
  current: number;
  select: (i: number) => void;
  baseYear: number | null;
  metric?: string;
}) {
  const actual = mode === "value";
  const isPersonnel = metric === "personnel";
  const series = rows.map((row) => ({
    ...row,
    values: row.points.map(({ value, index }) => {
      if (actual) return value == null ? null : isPersonnel ? Math.abs(value) : value;
      return index;
    }),
  }));
  const count = years.length;
  const metricKey = metric as AnnualComparisonKey;
  const metricLabel = annualComparisonLabels[metricKey] ?? "人件費";
  const unit = comparisonUnits[metricKey] ?? "百万円";
  const title = actual
    ? `${metricLabel}の年次実績（${unit}）`
    : `${metricLabel}指数（${baseYear}年度＝100）`;
  return (
    <Plot
      series={series}
      actual={actual}
      guides={actual ? [0] : series.some((row) => row.values.some((value) => value != null && value < 0)) ? [0, 100] : [100]}
      count={count}
      compact={compact}
      current={current}
      select={select}
      title={title}
      ariaLabel={`${title} ${rows.map((r) => r.name).join("・")}`}
      desc="各年度の値は下の全期間の表で確認できます。"
      regionLabel={`${metricLabel}の長期比較グラフ`}
      axisTransitionKey={`${metric}:${mode}`}
      tickFormat={actual && isRatioKey(metric) ? (value) => formatComparisonTick(metric, value) : undefined}
      labelAt={(i) =>
        compact
          ? i === 0 || i === Math.floor((count - 1) / 2) || i === count - 1
            ? [
                {
                  text: String(years[i]),
                  y: 292,
                  anchor:
                    i === 0 ? "start" : i === count - 1 ? "end" : "middle",
                },
              ]
            : []
          : [{ text: `${years[i]}年度`, y: 292, anchor: "middle" }]
      }
    />
  );
}
