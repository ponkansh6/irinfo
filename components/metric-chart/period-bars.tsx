"use client";

import { useId, useState, type ReactNode } from "react";
import { formatAmount } from "@/lib/format/number";
import { formatCompactTick, formatTick, getQuarterlyAxisScale, type AxisScale } from "./quarterly-axis";
import { useAxisTransition } from "./use-axis-transition";
import { useChartVisibility } from "./use-chart-visibility";
import motion from "./chart-motion.module.css";
import styles from "./period-bars.module.css";

type PeriodBarsProps = {
  title: string;
  scope: string;
  period?: string;
  points: readonly { label: string; value: number | null }[];
  summary: string;
  note: string;
  sources: ReactNode;
  /** When set, y-axis bounds transition only when this key changes. */
  axisTransitionKey?: string;
  /** Remounts only the details element (re-closing it) when this key changes. */
  detailsKey?: string;
};

const left = 106;
const right = 702;

export function PeriodBars(props: PeriodBarsProps) {
  const values = props.points.flatMap(({ value }) => (value === null ? [] : [value]));
  if (!values.length) return <p>対象期間の実績は開示されていません。</p>;
  const targetAxis = getQuarterlyAxisScale(values);
  return props.axisTransitionKey ? (
    <AnimatedPeriodBars {...props} targetAxis={targetAxis} />
  ) : (
    <PeriodBarsView {...props} axis={targetAxis} animateMarks />
  );
}

function AnimatedPeriodBars(props: PeriodBarsProps & { targetAxis: AxisScale }) {
  const { axis, animateMarks } = useAxisTransition(props.targetAxis, props.axisTransitionKey!, true);
  return <PeriodBarsView {...props} axis={axis} animateMarks={animateMarks} />;
}

function PeriodBarsView({
  title,
  scope,
  period,
  points,
  summary,
  note,
  sources,
  detailsKey,
  axis,
  animateMarks,
}: PeriodBarsProps & { axis: AxisScale; animateMarks: boolean }) {
  const [svg, setSvg] = useState<SVGSVGElement | null>(null);
  useChartVisibility(svg);
  const clipId = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const { ticks, lowerBound, upperBound } = axis;
  // For short disclosures, leave room for the exact amount at the end of each bar.
  const showAmounts = points.length <= 6;
  const top = showAmounts ? 40 : 24;
  const bottom = showAmounts ? 224 : 244;
  const y = (value: number) =>
    bottom - ((value - lowerBound) * (bottom - top)) / (upperBound - lowerBound);
  const zero = y(0);
  const step = (right - left) / points.length;
  const width = Math.min(82, step * 0.7);
  const range =
    points.length === 1 ? points[0].label : `${points[0].label}〜${points.at(-1)!.label}`;
  const caption = `${title}（${range}）`;
  const amount = (value: number | null) => (value === null ? "—" : formatAmount(value, "百万円"));

  return (
    <>
      <p className={styles.scope}>
        {period && <span className={styles.basis}>{scope}</span>}
        <span>{period ?? scope}（百万円）</span>
        {range}
      </p>
      <svg ref={setSvg} className={styles.chart} viewBox="0 0 720 296" role="img" focusable="false">
        <title>{caption}</title>
        <desc>
          {scope}。
          {points
            .map(({ label, value }) => `${label} ${value === null ? "データなし" : amount(value)}`)
            .join("、")}
          。{note}
        </desc>
        <defs>
          <clipPath id={clipId}>
            <rect x={left} y={top} width={right - left} height={bottom - top} />
          </clipPath>
        </defs>
        {ticks.map((tick) => (
          <g key={tick}>
            <line
              x1={left}
              x2={right}
              y1={y(tick)}
              y2={y(tick)}
              className={tick === 0 ? styles.baseline : styles.grid}
            />
            <text
              x={left - 10}
              y={y(tick)}
              textAnchor="end"
              dominantBaseline="middle"
              className={styles.full}
            >
              {formatTick(tick)}
            </text>
            <text
              x={left - 10}
              y={y(tick)}
              textAnchor="end"
              dominantBaseline="middle"
              className={styles.compact}
            >
              {formatCompactTick(tick)}
            </text>
          </g>
        ))}
        <g clipPath={`url(#${clipId})`}>
        {points.map(({ label, value }, index) => {
          const x = left + (index + 0.5) * step;
          const tick = label.replace(/年度|年12月期/, "");
          return (
            <g key={label}>
              {value === null ? (
                <text x={x} y={zero === top ? zero + 22 : zero - 10} textAnchor="middle">
                  —
                </text>
              ) : (
                <rect
                  x={x - width / 2}
                  y={value === 0 ? zero - 1 : Math.min(y(value), zero)}
                  width={width}
                  height={value === 0 ? 2 : Math.abs(y(value) - zero)}
                  rx="3"
                  className={animateMarks ? (value >= 0 ? motion.barGrowPositive : motion.barGrowNegative) : undefined}
                >
                  <title>{`${label}　${amount(value)}`}</title>
                </rect>
              )}
              {showAmounts && value !== null && (
                <text
                  x={x}
                  y={y(value) + (value < 0 ? 27 : -10)}
                  textAnchor="middle"
                  className={styles.amount}
                >
                  {formatTick(value)}
                </text>
              )}
              <text x={x} y="277" textAnchor="middle" className={styles.full}>
                {tick}
              </text>
              <text
                x={x}
                y="280"
                textAnchor="middle"
                className={`${styles.compact} ${styles.shortPeriod}`}
              >
                {points.length <= 2 ? label : tick.slice(2)}
              </text>
            </g>
          );
        })}
        </g>
      </svg>
      <details key={detailsKey} className={styles.details}>
        <summary>{summary}</summary>
        <p>{note}</p>
        <table>
          <caption>{caption}</caption>
          <thead>
            <tr>
              <th scope="col">期間</th>
              <th scope="col">金額</th>
            </tr>
          </thead>
          <tbody>
            {points.map(({ label, value }) => (
              <tr key={label}>
                <th scope="row">{label}</th>
                <td>{amount(value)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {sources}
      </details>
    </>
  );
}
