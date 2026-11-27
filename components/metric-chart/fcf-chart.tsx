import type { FcfSeries } from "@/lib/data/companies/ntt-quarterly";
import { formatAmount } from "@/lib/format/number";
import {
  formatCompactTick,
  formatTick,
  getQuarterlyAxisScale,
} from "./quarterly-chart";
import styles from "./fcf-chart.module.css";

type FcfChartProps = {
  series: FcfSeries;
};

const VIEW_WIDTH = 720;
const VIEW_HEIGHT = 276;
const PLOT_LEFT = 64;
const PLOT_RIGHT = 656;
const PLOT_TOP = 44;
const PLOT_BOTTOM = 220;
const BAR_WIDTH = 32;
const GROUP_GAP = 18;
const SLOT_WIDTH = (PLOT_RIGHT - PLOT_LEFT - 2 * GROUP_GAP) / 10;
const YEAR_GROUPS = [
  { label: "2024", startIndex: 0, endIndex: 4 },
  { label: "2025", startIndex: 4, endIndex: 8 },
  { label: "2026", startIndex: 8, endIndex: 10 },
] as const;
const QUARTER_LABELS = ["Q1", "Q2", "Q3", "Q4"] as const;

export function FcfChart({ series }: FcfChartProps) {
  const values = series.points.map((point) => point.value);
  const { lowerBound, upperBound, ticks } = getQuarterlyAxisScale(values);
  const plotHeight = PLOT_BOTTOM - PLOT_TOP;
  const yOf = (value: number) =>
    PLOT_BOTTOM -
    ((value - lowerBound) / (upperBound - lowerBound)) * plotHeight;
  const zeroY = yOf(0);
  const formatValue = (value: number) => formatAmount(value, series.unit);

  const description = [
    ...series.points.map(
      (point) => `${point.label}: ${formatValue(point.value)}`,
    ),
    `単位: ${series.unit}`,
    `算出方法: ${series.note}（累計値の差し引きで算出）`,
    "2026年度はQ2まで公表済み",
  ].join("。");

  const polylinePoints = series.points
    .map((point, index) => {
      const groupIndex = YEAR_GROUPS.findIndex(
        (group) => index >= group.startIndex && index < group.endIndex,
      );
      const x =
        PLOT_LEFT +
        SLOT_WIDTH * index +
        GROUP_GAP * groupIndex +
        SLOT_WIDTH / 2;
      const y = yOf(point.value);
      return `${x},${y}`;
    })
    .join(" ");

  return (
    <figure className={styles.figure}>
      <h3 className={styles.title}>{series.label}</h3>
      <p id={`fcf-chart-${series.key}-scroll-hint`} className={styles.scrollHint}>
        グラフは横にスクロールできます
      </p>
      <div
        className={styles.chartViewport}
        role="region"
        aria-label={`${series.label}のグラフ`}
        aria-describedby={`fcf-chart-${series.key}-scroll-hint`}
        tabIndex={0}
      >
        <svg
          className={styles.chart}
          viewBox={`0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`}
          role="img"
          focusable="false"
        >
          <title>{`${series.label}の2024年度Q1〜2026年度Q2四半期別推移`}</title>
          <desc>{description}</desc>
          <text className={styles.unitLabel} x={PLOT_LEFT} y={VIEW_HEIGHT - 2}>
            （{series.unit}）
          </text>
          {YEAR_GROUPS.map((group, groupIndex) => {
            const count = group.endIndex - group.startIndex;
            const center =
              PLOT_LEFT +
              SLOT_WIDTH * (group.startIndex + (count - 1) / 2) +
              GROUP_GAP * groupIndex;
            return (
              <text
                key={group.label}
                className={styles.groupLabel}
                x={center}
                y={16}
                textAnchor="middle"
              >
                {group.label}年度
              </text>
            );
          })}
          <text className={styles.groupNote} x={PLOT_RIGHT} y={30} textAnchor="end">
            2026年度はQ2まで公表済み
          </text>
          {ticks.map((tick) => {
            const y = yOf(tick);
            return (
              <g key={tick}>
                <line
                  className={tick === 0 ? styles.baseline : styles.grid}
                  x1={PLOT_LEFT}
                  x2={PLOT_RIGHT}
                  y1={y}
                  y2={y}
                />
                <text
                  className={styles.tickLabel}
                  x={PLOT_LEFT - 8}
                  y={y + 4}
                  textAnchor="end"
                >
                  {formatTick(tick)}
                </text>
                <text
                  className={styles.tickLabelCompact}
                  x={PLOT_LEFT - 2}
                  y={y + 4}
                  textAnchor="end"
                >
                  {formatCompactTick(tick)}
                </text>
              </g>
            );
          })}
          {YEAR_GROUPS.slice(0, -1).map((group, index) => {
            const x =
              PLOT_LEFT +
              SLOT_WIDTH * group.endIndex +
              GROUP_GAP * (index + 1) -
              GROUP_GAP / 2;
            return (
              <line
                key={group.label}
                className={styles.separator}
                x1={x}
                x2={x}
                y1={PLOT_TOP - 8}
                y2={PLOT_BOTTOM + 4}
              />
            );
          })}
          {series.points.map((point, index) => {
            const groupIndex = YEAR_GROUPS.findIndex(
              (group) => index >= group.startIndex && index < group.endIndex,
            );
            const yearGroup = YEAR_GROUPS[groupIndex];
            const quarterIndex = index - yearGroup.startIndex;
            const x =
              PLOT_LEFT +
              SLOT_WIDTH * index +
              GROUP_GAP * groupIndex +
              (SLOT_WIDTH - BAR_WIDTH) / 2;
            const valueY = yOf(point.value);
            const top = Math.min(valueY, zeroY);
            const height = Math.abs(valueY - zeroY);
            const shortLabel = `${yearGroup.label.slice(-2)}${QUARTER_LABELS[quarterIndex]}`;
            const isPositive = point.value >= 0;

            return (
              <g key={point.periodId}>
                <rect
                  className={isPositive ? styles.barPositive : styles.barNegative}
                  x={x}
                  y={top}
                  width={BAR_WIDTH}
                  height={height}
                  rx="3"
                />
                <text
                  className={styles.yearTickLabel}
                  x={x + BAR_WIDTH / 2}
                  y={PLOT_BOTTOM + 18}
                  textAnchor="middle"
                >
                  {yearGroup.label}
                </text>
                <text
                  className={styles.quarterLabel}
                  x={x + BAR_WIDTH / 2}
                  y={PLOT_BOTTOM + 34}
                  textAnchor="middle"
                >
                  {QUARTER_LABELS[quarterIndex]}
                </text>
                <text
                  className={styles.shortLabel}
                  x={x + BAR_WIDTH / 2}
                  y={PLOT_BOTTOM + 26}
                  textAnchor="middle"
                >
                  {shortLabel}
                </text>
              </g>
            );
          })}
          <polyline className={styles.line} points={polylinePoints} />
          {series.points.map((point, index) => {
            const groupIndex = YEAR_GROUPS.findIndex(
              (group) => index >= group.startIndex && index < group.endIndex,
            );
            const x =
              PLOT_LEFT +
              SLOT_WIDTH * index +
              GROUP_GAP * groupIndex +
              SLOT_WIDTH / 2;
            const y = yOf(point.value);
            return (
              <circle
                key={`marker-${point.periodId}`}
                className={styles.marker}
                cx={x}
                cy={y}
                r={4}
              />
            );
          })}
        </svg>
      </div>
      <figcaption className={styles.caption}>
        {series.label}（単位: {series.unit}）・{series.note}（累計値の差し引きで算出）　2026年度はQ2まで公表済み
      </figcaption>
      <div className={styles.visuallyHidden}>
        <table>
          <caption>{series.label}の四半期別推移（2024年度Q1〜2026年度Q2）</caption>
          <thead>
            <tr>
              <th scope="col">四半期</th>
              <th scope="col">値</th>
            </tr>
          </thead>
          <tbody>
            {series.points.map((point) => (
              <tr key={point.periodId}>
                <th scope="row">{point.label}</th>
                <td>{formatValue(point.value)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <td colSpan={2}>
                <span>単位: {series.unit}</span>・{series.note}（累計値の差し引きで算出）
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </figure>
  );
}
