"use client";

import { useState, type ReactNode } from "react";
import { formatAmount } from "@/lib/format/number";
import { formatCompactTick, formatTick, getQuarterlyAxisScale } from "./quarterly-axis";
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
};

const left = 106;
const right = 702;

export function PeriodBars({
  title,
  scope,
  period,
  points,
  summary,
  note,
  sources,
}: PeriodBarsProps) {
  const [svg, setSvg] = useState<SVGSVGElement | null>(null);
  useChartVisibility(svg);
  const values = points.flatMap(({ value }) => (value === null ? [] : [value]));
  if (!values.length) return <p>対象期間の実績は開示されていません。</p>;

  const { ticks, lowerBound, upperBound } = getQuarterlyAxisScale(values);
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
                  className={value >= 0 ? motion.barGrowPositive : motion.barGrowNegative}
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
      </svg>
      <details className={styles.details}>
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
