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
const VIEW_HEIGHT = 340;
const PLOT_LEFT = 64;
const PLOT_RIGHT = 656;
const PLOT_TOP = 96;
const PLOT_BOTTOM = 276;
const BAR_WIDTH = 13;
const BAR_GAP = 2;
const GROUP_GAP = 18;
const SLOT_WIDTH = (PLOT_RIGHT - PLOT_LEFT - 2 * GROUP_GAP) / 10;
const YEAR_GROUPS = [
  { label: "2024", startIndex: 0, endIndex: 4 },
  { label: "2025", startIndex: 4, endIndex: 8 },
  { label: "2026", startIndex: 8, endIndex: 10 },
] as const;
const QUARTER_LABELS = ["Q1", "Q2", "Q3", "Q4"] as const;

export function FcfChart({ series }: FcfChartProps) {
  const allValues = series.points.flatMap((point) => [
    point.value,
    point.operatingCashFlow,
    point.investingCashFlow,
  ]);
  const { lowerBound, upperBound, ticks } = getQuarterlyAxisScale(allValues);
  const plotHeight = PLOT_BOTTOM - PLOT_TOP;
  const yOf = (value: number) =>
    PLOT_BOTTOM -
    ((value - lowerBound) / (upperBound - lowerBound)) * plotHeight;
  const zeroY = yOf(0);
  const formatValue = (value: number) => formatAmount(value, series.unit);

  const description = [
    ...series.points.map(
      (point) =>
        `${point.label}: 営業CF ${formatValue(point.operatingCashFlow)}, 投資CF ${formatValue(point.investingCashFlow)}, FCF ${formatValue(point.value)}`,
    ),
    `単位: ${series.unit}`,
    `算出方法: ${series.note}（累計値の差し引きで算出）。なおFCFは投資CFのうち設備投資のみを差し引くため営業CF＋投資CFとは一致しません。`,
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

          {/* 凡例 */}
          <g transform={`translate(${PLOT_LEFT}, 18)`} className={styles.legend}>
            <g transform="translate(0, 0)">
              <rect x="0" y="0" width="10" height="10" rx="2" className={styles.legendOp} />
              <text x="14" y="9" className={styles.legendText}>営業CF</text>
            </g>
            <g transform="translate(80, 0)">
              <rect x="0" y="0" width="10" height="10" rx="2" className={styles.legendInv} />
              <text x="14" y="9" className={styles.legendText}>投資CF</text>
            </g>
            <g transform="translate(160, 0)">
              <line x1="0" y1="5" x2="12" y2="5" className={styles.legendLine} />
              <circle cx="6" cy="5" r="3" className={styles.legendMarker} />
              <text x="18" y="9" className={styles.legendText}>FCF</text>
            </g>
          </g>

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
                y={52}
                textAnchor="middle"
              >
                {group.label}年度
              </text>
            );
          })}
          <text className={styles.groupNote} x={PLOT_RIGHT} y={72} textAnchor="end">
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
            const slotX =
              PLOT_LEFT +
              SLOT_WIDTH * index +
              GROUP_GAP * groupIndex;

            const totalGroupWidth = BAR_WIDTH * 2 + BAR_GAP;
            const opX = slotX + (SLOT_WIDTH - totalGroupWidth) / 2;
            const invX = opX + BAR_WIDTH + BAR_GAP;

            const opY = yOf(point.operatingCashFlow);
            const opTop = Math.min(opY, zeroY);
            const opHeight = Math.abs(opY - zeroY);

            const invY = yOf(point.investingCashFlow);
            const invTop = Math.min(invY, zeroY);
            const invHeight = Math.abs(invY - zeroY);

            const shortLabel = `${yearGroup.label.slice(-2)}${QUARTER_LABELS[quarterIndex]}`;

            return (
              <g key={point.periodId}>
                <rect
                  className={`${point.operatingCashFlow >= 0 ? styles.barOpPositive : styles.barOpNegative} ${styles.barOperating}`}
                  x={opX}
                  y={opTop}
                  width={BAR_WIDTH}
                  height={opHeight}
                  rx="2"
                />
                <rect
                  className={`${point.investingCashFlow >= 0 ? styles.barInvPositive : styles.barInvNegative} ${styles.barInvesting}`}
                  x={invX}
                  y={invTop}
                  width={BAR_WIDTH}
                  height={invHeight}
                  rx="2"
                />
                <text
                  className={styles.yearTickLabel}
                  x={slotX + SLOT_WIDTH / 2}
                  y={PLOT_BOTTOM + 18}
                  textAnchor="middle"
                >
                  {yearGroup.label}
                </text>
                <text
                  className={styles.quarterLabel}
                  x={slotX + SLOT_WIDTH / 2}
                  y={PLOT_BOTTOM + 34}
                  textAnchor="middle"
                >
                  {QUARTER_LABELS[quarterIndex]}
                </text>
                <text
                  className={styles.shortLabel}
                  x={slotX + SLOT_WIDTH / 2}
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
        {series.label}（単位: {series.unit}）・{series.note}（累計値の差し引きで算出）。※FCFは投資CFのうち設備投資のみを差し引くため、営業CF＋投資CFとは一致しません。　2026年度はQ2まで公表済み
      </figcaption>
      <div className={styles.visuallyHidden}>
        <table>
          <caption>{series.label}の四半期別推移（2024年度Q1〜2026年度Q2）</caption>
          <thead>
            <tr>
              <th scope="col">四半期</th>
              <th scope="col">営業CF</th>
              <th scope="col">投資CF</th>
              <th scope="col">FCF</th>
            </tr>
          </thead>
          <tbody>
            {series.points.map((point) => (
              <tr key={point.periodId}>
                <th scope="row">{point.label}</th>
                <td>{formatValue(point.operatingCashFlow)}</td>
                <td>{formatValue(point.investingCashFlow)}</td>
                <td>{formatValue(point.value)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <td colSpan={4}>
                <span>単位: {series.unit}</span>・{series.note}（累計値の差し引きで算出）。※FCFは投資CFのうち設備投資のみを差し引くため営業CF＋投資CFとは一致しません。
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </figure>
  );
}
