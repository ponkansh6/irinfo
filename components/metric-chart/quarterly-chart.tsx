import type { QuarterlySeries } from "@/lib/data/quarterly";
import { formatAmount } from "@/lib/format/number";
import styles from "./quarterly-chart.module.css";

type QuarterlyChartProps = {
  series: QuarterlySeries<string>;
};

type AxisScale = {
  step: number;
  lowerBound: number;
  upperBound: number;
  ticks: readonly number[];
};

const VIEW_WIDTH = 720;
const VIEW_HEIGHT = 276;
const PLOT_LEFT = 64;
const PLOT_RIGHT = 656;
const PLOT_TOP = 44;
const PLOT_BOTTOM = 220;
const BAR_WIDTH = 40;
const GROUP_GAP = 18;
const AXIS_FACTORS = [1, 2, 2.5, 5, 10] as const;
const QUARTER_LABELS = ["Q1", "Q2", "Q3", "Q4"] as const;

function normalize(value: number): number {
  return Number(value.toPrecision(12));
}

function ticksBetween(lowerBound: number, upperBound: number, step: number) {
  const ticks: number[] = [];
  for (
    let tick = lowerBound;
    tick <= upperBound + step / 1000;
    tick = normalize(tick + step)
  ) {
    ticks.push(normalize(tick));
  }
  return ticks;
}

export function getQuarterlyAxisScale(values: readonly number[]): AxisScale {
  if (values.length === 0 || values.some((value) => !Number.isFinite(value))) {
    throw new RangeError("グラフの値が不正です");
  }

  const min = Math.min(0, ...values);
  const max = Math.max(0, ...values);
  if (min === 0 && max === 0) {
    return { step: 1, lowerBound: 0, upperBound: 4, ticks: [0, 1, 2, 3, 4] };
  }

  const rawStep = (max - min) / 4;
  const magnitude = 10 ** Math.floor(Math.log10(rawStep));
  const factor =
    AXIS_FACTORS.find((candidate) => rawStep / magnitude <= candidate) ?? 10;
  let step = normalize(factor * magnitude);
  let lowerBound = normalize(Math.floor(min / step) * step);
  let upperBound = normalize(Math.ceil(max / step) * step);
  let ticks = ticksBetween(lowerBound, upperBound, step);

  while (ticks.length > 6) {
    const index = AXIS_FACTORS.indexOf(
      Number((step / 10 ** Math.floor(Math.log10(step))).toFixed(6)) as (typeof AXIS_FACTORS)[number],
    );
    const nextFactor = AXIS_FACTORS[index + 1] ?? 1;
    const nextMagnitude = index === AXIS_FACTORS.length - 1 ? 10 ** (Math.floor(Math.log10(step)) + 1) : 10 ** Math.floor(Math.log10(step));
    step = normalize(nextFactor * nextMagnitude);
    lowerBound = normalize(Math.floor(min / step) * step);
    upperBound = normalize(Math.ceil(max / step) * step);
    ticks = ticksBetween(lowerBound, upperBound, step);
  }

  while (ticks.length < 4) {
    step = normalize(step / 2);
    lowerBound = normalize(Math.floor(min / step) * step);
    upperBound = normalize(Math.ceil(max / step) * step);
    ticks = ticksBetween(lowerBound, upperBound, step);
  }

  return { step, lowerBound, upperBound, ticks };
}

export function formatTick(value: number): string {
  return new Intl.NumberFormat("ja-JP", { maximumFractionDigits: 2 }).format(value);
}

export function formatCompactTick(value: number): string {
  if (value === 0) {
    return "0";
  }

  const compact = new Intl.NumberFormat("ja-JP", {
    maximumFractionDigits: 2,
  });
  if (Math.abs(value) >= 1_000_000) {
    return `${compact.format(value / 1_000_000)}兆`;
  }
  return `${compact.format(value / 100)}億`;
}

export function QuarterlyChart({ series }: QuarterlyChartProps) {
  const values = series.points.map((point) => point.value);
  const { lowerBound, upperBound, ticks } = getQuarterlyAxisScale(values);
  const plotHeight = PLOT_BOTTOM - PLOT_TOP;
  const yOf = (value: number) =>
    PLOT_BOTTOM -
    ((value - lowerBound) / (upperBound - lowerBound)) * plotHeight;
  const zeroY = yOf(0);
  const formatValue = (value: number) => formatAmount(value, series.unit);

  const yearGroups = series.chart?.yearGroups ?? [
    { label: "2024", suffix: "年度", startIndex: 0, endIndex: 4 },
    { label: "2025", suffix: "年度", startIndex: 4, endIndex: 8 },
    { label: "2026", suffix: "年度", startIndex: 8, endIndex: series.points.length },
  ];
  const latestNote = series.latestNote ?? series.chart?.latestNote ?? "2026年度はQ2まで公表済み";
  const rangeLabel = series.chart?.rangeLabel ?? "2024年度Q1〜2026年度Q2";
  const slotWidth =
    (PLOT_RIGHT - PLOT_LEFT - GROUP_GAP * (yearGroups.length - 1)) / series.points.length;

  const description = [
    ...series.points.map(
      (point) => `${point.label}: ${formatValue(point.value)}`,
    ),
    `単位: ${series.unit}`,
    `算出方法: ${series.note}`,
    latestNote,
  ].join("。");

  return (
    <figure className={styles.figure}>
      <h3 className={styles.title}>{series.label}</h3>
      <p id={`quarterly-chart-${series.key}-scroll-hint`} className={styles.scrollHint}>
        グラフは横にスクロールできます
      </p>
      <div
        className={styles.chartViewport}
        role="region"
        aria-label={`${series.label}のグラフ`}
        aria-describedby={`quarterly-chart-${series.key}-scroll-hint`}
        tabIndex={0}
      >
        <svg
          className={styles.chart}
          viewBox={`0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`}
          role="img"
          focusable="false"
        >
          <title>{`${series.label}の${rangeLabel}四半期別推移`}</title>
          <desc>{description}</desc>
          <text className={styles.unitLabel} x={PLOT_LEFT} y={VIEW_HEIGHT - 2}>
            （{series.unit}）
          </text>
          {yearGroups.map((group, groupIndex) => {
            const count = group.endIndex - group.startIndex;
            const center =
              PLOT_LEFT +
              slotWidth * (group.startIndex + (count - 1) / 2) +
              GROUP_GAP * groupIndex;
            const suffix = group.suffix ?? "年度";
            return (
              <text
                key={group.label}
                className={styles.groupLabel}
                x={center}
                y={16}
                textAnchor="middle"
              >
                {group.label}{suffix}
              </text>
            );
          })}
          <text className={styles.groupNote} x={PLOT_RIGHT} y={30} textAnchor="end">
            {latestNote}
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
          {yearGroups.slice(0, -1).map((group, index) => {
            const x =
              PLOT_LEFT +
              slotWidth * group.endIndex +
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
            const groupIndex = yearGroups.findIndex(
              (group) => index >= group.startIndex && index < group.endIndex,
            );
            const yearGroup = yearGroups[groupIndex];
            const quarterIndex = index - yearGroup.startIndex;
            const x =
              PLOT_LEFT +
              slotWidth * index +
              GROUP_GAP * groupIndex +
              (slotWidth - BAR_WIDTH) / 2;
            const valueY = yOf(point.value);
            const top = Math.min(valueY, zeroY);
            const height = Math.abs(valueY - zeroY);
            const shortLabel = `${yearGroup.label.slice(-2)}${QUARTER_LABELS[quarterIndex]}`;
            return (
              <g key={point.periodId}>
                <rect
                  className={styles[`bar${yearGroup.label}` as "bar2024" | "bar2025" | "bar2026"] ?? styles.bar2024}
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
        </svg>
      </div>
      <figcaption className={styles.caption}>
        {series.label}（単位: {series.unit}）・{series.note}　{latestNote}
      </figcaption>
      <div className={styles.visuallyHidden}>
        <table>
          <caption>{series.label}の四半期別業績（{rangeLabel}）</caption>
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
                <span>単位: {series.unit}</span>・{series.note}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </figure>
  );
}
