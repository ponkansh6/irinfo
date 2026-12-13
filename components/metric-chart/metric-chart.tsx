import type { ComparisonSeries } from "@/lib/data/schema";
import { formatAmount } from "@/lib/format/number";
import styles from "./metric-chart.module.css";

type MetricChartProps = {
  series: ComparisonSeries;
};

const VIEW_WIDTH = 360;
const PLOT_LEFT = 58;
const PLOT_RIGHT = 348;
const BASELINE_Y = 150;
const TOP_Y = 28;
const MAX_BAR_HEIGHT = BASELINE_Y - TOP_Y;
const BAR_WIDTH = 56;
const AXIS_FACTORS = [1, 2, 2.5, 5, 10];

function normalize(value: number): number {
  return Number(value.toPrecision(12));
}

export function getAxisScale(maxValue: number) {
  if (!Number.isFinite(maxValue) || maxValue < 0) {
    throw new RangeError(`maxValue must be a non-negative finite number: ${maxValue}`);
  }
  if (maxValue === 0) {
    return { step: 1, upperBound: 4, ticks: [0, 1, 2, 3, 4] };
  }

  const rawStep = maxValue / 4;
  const magnitude = 10 ** Math.floor(Math.log10(rawStep));
  const factor =
    AXIS_FACTORS.find((candidate) => rawStep / magnitude <= candidate) ?? 10;
  const step = normalize(factor * magnitude);
  const upperBound = normalize(Math.ceil(maxValue / step) * step);
  const tickCount = Math.round(upperBound / step);
  const ticks = Array.from({ length: tickCount + 1 }, (_, index) =>
    normalize(index * step),
  );

  return { step, upperBound, ticks };
}

export function getBarHeights(values: readonly number[], upperBound: number) {
  if (!Number.isFinite(upperBound) || upperBound <= 0) {
    throw new RangeError(`upperBound must be a positive finite number: ${upperBound}`);
  }
  return values.map((value) => (value / upperBound) * MAX_BAR_HEIGHT);
}

export function formatTick(value: number) {
  return new Intl.NumberFormat("ja-JP", { maximumFractionDigits: 2 }).format(value);
}

export function MetricChart({ series }: MetricChartProps) {
  const values = series.points.map((point) => point.value);
  const { upperBound, ticks } = getAxisScale(Math.max(...values));
  const heights = getBarHeights(values, upperBound);
  const slotWidth = (PLOT_RIGHT - PLOT_LEFT) / series.points.length;
  const tickY = (value: number) => BASELINE_Y - (value / upperBound) * MAX_BAR_HEIGHT;
  const formatValue = (value: number) => formatAmount(value, series.unit);
  const description = [
    ...series.points.map(
      (point) => `${point.label}: ${formatValue(point.value)}`,
    ),
    `単位: ${series.unit}`,
    `出典: ${series.historySource.label}（${series.historySource.url}、取得日 ${series.historySource.retrievedAt}、${series.historyNote}）`,
    `出典: ${series.source.label}（${series.source.url}、取得日 ${series.source.retrievedAt}）`,
  ].join("。");

  return (
    <figure className={styles.figure}>
      <h3 className={styles.title}>{series.label}</h3>
      <svg
        className={styles.chart}
        viewBox={`0 0 ${VIEW_WIDTH} 176`}
        role="img"
        focusable="false"
      >
        <title>{series.label}の2024年度・2025年度・2026年度中間期比較</title>
        <desc>{description}</desc>
        <text className={styles.unitLabel} x={PLOT_LEFT} y={14}>
          （{series.unit}）
        </text>
        {ticks.map((tick) => (
          <g key={tick}>
            <line
              className={tick === 0 ? styles.baseline : styles.grid}
              x1={PLOT_LEFT}
              x2={PLOT_RIGHT}
              y1={tickY(tick)}
              y2={tickY(tick)}
            />
            <text
              className={styles.tickLabel}
              x={PLOT_LEFT - 8}
              y={tickY(tick) + 4}
              textAnchor="end"
            >
              {formatTick(tick)}
            </text>
          </g>
        ))}
        {series.points.map((point, index) => {
          const height = heights[index];
          const x = PLOT_LEFT + slotWidth * index + (slotWidth - BAR_WIDTH) / 2;
          const barClassName =
            index === series.points.length - 1
              ? styles.barLatest
              : index === series.points.length - 2
                ? styles.barMiddle
                : styles.barOldest;
          return (
            <g key={point.year}>
              <rect
                className={barClassName}
                x={x}
                y={BASELINE_Y - height}
                width={BAR_WIDTH}
                height={height}
                rx="3"
              />
              <text
                className={styles.yearLabel}
                x={x + BAR_WIDTH / 2}
                y={BASELINE_Y + 18}
                textAnchor="middle"
              >
                {point.label.slice(0, 4)}
              </text>
            </g>
          );
        })}
      </svg>
      <figcaption className={styles.caption}>
        <span>{series.label}（単位: {series.unit}）・{series.historyNote}: </span>
        <a href={series.historySource.url} target="_blank" rel="noopener noreferrer">
          {series.historySource.label}
        </a>
        <span>　取得日 {series.historySource.retrievedAt}</span>
      </figcaption>
      <table className={styles.visuallyHidden}>
        <caption>{series.label}の年度別中間業績</caption>
        <thead>
          <tr>
            <th scope="col">年度</th>
            <th scope="col">値</th>
          </tr>
        </thead>
        <tbody>
          {series.points.map((point) => (
            <tr key={point.year}>
              <th scope="row">{point.label}</th>
              <td>{formatValue(point.value)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <td colSpan={2}>
              <span>単位: {series.unit}</span>・出典: {series.historySource.label}（
              {series.historySource.url}、取得日 {series.historySource.retrievedAt}）
            </td>
          </tr>
        </tfoot>
      </table>
    </figure>
  );
}
