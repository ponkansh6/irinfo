import { useId } from "react";
import type { EarningsSummary, FinancialMetric } from "@/lib/data/schema";
import { formatAmount } from "@/lib/format/number";
import {
  formatCompactTick,
  formatTick,
  getQuarterlyAxisScale,
} from "@/components/metric-chart/quarterly-chart";
import styles from "./profit-waterfall-chart.module.css";

type ProfitWaterfallChartProps = {
  summary: EarningsSummary;
};

const VIEW_WIDTH = 720;
const VIEW_HEIGHT = 332;
const PLOT_LEFT = 74;
const PLOT_RIGHT = 690;
const PLOT_TOP = 38;
const PLOT_BOTTOM = 222;
const BAR_WIDTH = 52;

type WaterfallStep = {
  key: string;
  label: string;
  value: number;
  start: number;
  end: number;
  total: boolean;
  group: "収益→営業利益" | "営業利益→帰属利益" | "合計";
};

function findMetric(summary: EarningsSummary, key: string): FinancialMetric | undefined {
  return summary.metrics.find((metric) => metric.key === key);
}

function formatVisibleValue(value: number) {
  return new Intl.NumberFormat("ja-JP", { maximumFractionDigits: 2 }).format(value);
}

function yOf(value: number, lowerBound: number, upperBound: number) {
  return PLOT_BOTTOM -
    ((value - lowerBound) / (upperBound - lowerBound)) * (PLOT_BOTTOM - PLOT_TOP);
}

function buildBridgeSteps(
  items: Array<{ label: string; value: number }> | undefined,
  fallback: { label: string; value: number },
  startValue: number,
  keyPrefix: string,
  group: WaterfallStep["group"],
): WaterfallStep[] {
  let currentValue = startValue;
  return (items ?? [fallback]).map((item, index) => {
    const start = currentValue;
    currentValue += item.value;
    return {
      key: `${keyPrefix}-${index}`,
      label: item.label,
      value: item.value,
      start,
      end: currentValue,
      total: false,
      group,
    };
  });
}

export function ProfitWaterfallChart({ summary }: ProfitWaterfallChartProps) {
  const id = useId();
  const revenue = findMetric(summary, "operatingRevenue");
  const operatingIncome = findMetric(summary, "operatingIncome");
  const attributableIncome = findMetric(summary, "netIncomeAttributableToOwners");
  const metrics = [revenue, operatingIncome, attributableIncome];

  if (
    metrics.some((metric) => !metric || metric.value === null) ||
    new Set(metrics.map((metric) => metric?.unit)).size !== 1 ||
    metrics.some((metric) => !Number.isFinite(metric?.value))
  ) {
    return (
      <figure className={styles.figure}>
        <h3 className={styles.title}>当期の売上から帰属利益まで</h3>
        <p className={styles.empty}>必要な当期の財務データが揃っていません。</p>
      </figure>
    );
  }

  const [revenueMetric, operatingIncomeMetric, attributableIncomeMetric] = metrics as [
    FinancialMetric,
    FinancialMetric,
    FinancialMetric,
  ];
  const revenueValue = revenueMetric.value!;
  const operatingIncomeValue = operatingIncomeMetric.value!;
  const attributableIncomeValue = attributableIncomeMetric.value!;
  const unit = revenueMetric.unit;
  if (unit === "%") {
    return (
      <figure className={styles.figure}>
        <h3 className={styles.title}>当期の売上から帰属利益まで</h3>
        <p className={styles.empty}>金額単位のデータが揃っていません。</p>
      </figure>
    );
  }

  const breakdown = summary.profitBreakdown;
  const matchesDifference = (
    items: Array<{ value: number }> | undefined,
    difference: number,
  ) => {
    if (!items?.length || items.some((item) => !Number.isFinite(item.value))) return false;
    return items.reduce((sum, item) => sum + item.value, 0) === difference;
  };
  const hasMatchingUnit = breakdown?.unit === unit;
  const operatingItems = hasMatchingUnit && matchesDifference(
    breakdown.operating,
    operatingIncomeValue - revenueValue,
  ) ? breakdown.operating : undefined;
  const attributableItems = hasMatchingUnit && matchesDifference(
    breakdown.attributable,
    attributableIncomeValue - operatingIncomeValue,
  ) ? breakdown.attributable : undefined;
  const steps: WaterfallStep[] = [
    {
      key: "revenue",
      label: revenueMetric.label,
      value: revenueValue,
      start: 0,
      end: revenueValue,
      total: true,
      group: "合計",
    },
    ...buildBridgeSteps(
      operatingItems,
      {
        label: `${revenueMetric.label}から${operatingIncomeMetric.label}への増減`,
        value: operatingIncomeValue - revenueValue,
      },
      revenueValue,
      "operating-change",
      "収益→営業利益",
    ),
    {
      key: "operating-income",
      label: operatingIncomeMetric.label,
      value: operatingIncomeValue,
      start: 0,
      end: operatingIncomeValue,
      total: true,
      group: "合計",
    },
    ...buildBridgeSteps(
      attributableItems,
      {
        label: `${operatingIncomeMetric.label}から${attributableIncomeMetric.label}への増減`,
        value: attributableIncomeValue - operatingIncomeValue,
      },
      operatingIncomeValue,
      "attributable-change",
      "営業利益→帰属利益",
    ),
    {
      key: "attributable-income",
      label: attributableIncomeMetric.label,
      value: attributableIncomeValue,
      start: 0,
      end: attributableIncomeValue,
      total: true,
      group: "合計",
    },
  ];
  const { lowerBound, upperBound, ticks } = getQuarterlyAxisScale([
    0,
    revenueValue,
    operatingIncomeValue,
    attributableIncomeValue,
    ...steps.flatMap((step) => [step.start, step.end]),
  ]);
  const y = (value: number) => yOf(value, lowerBound, upperBound);
  const zeroY = y(0);
  const unitName = unit;
  const description = `${summary.period.label}の${revenueMetric.label}から${operatingIncomeMetric.label}までを${operatingItems ? operatingItems.map((item) => item.label).join("、") : "一括の増減"}、${operatingIncomeMetric.label}から${attributableIncomeMetric.label}までを${attributableItems ? attributableItems.map((item) => item.label).join("、") : "一括の増減"}で示すウォーターフォールです。3つの合計はゼロ起点です。単位は${unitName}です。`;
  const mobileScale = upperBound - lowerBound;
  const mobilePosition = (value: number) => ((value - lowerBound) / mobileScale) * 100;

  return (
    <figure className={styles.figure}>
      <h3 className={styles.title}>当期の売上から帰属利益まで</h3>
      <p className={styles.period}>{summary.period.label}{summary.period.isCumulative ? "（累計）" : ""}</p>
      <svg
        className={`${styles.chart} ${styles.desktopChart}`}
        viewBox={`0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`}
        role="img"
        aria-labelledby={`${id}-title ${id}-description`}
      >
        <title id={`${id}-title`}>当期の売上から帰属利益まで</title>
        <desc id={`${id}-description`}>{description}</desc>
        {ticks.map((tick) => {
          const tickY = y(tick);
          return (
            <g key={tick}>
              <line
                className={tick === 0 ? styles.zeroLine : styles.gridLine}
                x1={PLOT_LEFT}
                x2={PLOT_RIGHT}
                y1={tickY}
                y2={tickY}
              />
              <text className={styles.tickLabel} x={PLOT_LEFT - 8} y={tickY + 4} textAnchor="end">
                {formatTick(tick)}
              </text>
              <text className={styles.tickLabelCompact} x={PLOT_LEFT - 8} y={tickY + 4} textAnchor="end">
                {formatCompactTick(tick)}
              </text>
            </g>
          );
        })}
        {steps.map((step, index) => {
          const slotWidth = (PLOT_RIGHT - PLOT_LEFT) / steps.length;
          const barWidth = Math.min(BAR_WIDTH, slotWidth * 0.72);
          const x = PLOT_LEFT + slotWidth * index + (slotWidth - barWidth) / 2;
          const upperY = Math.min(y(step.start), y(step.end));
          const rawHeight = Math.abs(y(step.end) - y(step.start));
          const height = Math.max(rawHeight, 2);
          const barY = rawHeight === 0 ? zeroY - 1 : upperY;
          const positive = step.value >= 0;
          const valueY = step.total && step.value < 0
            ? Math.min(PLOT_BOTTOM + 8, upperY + height + 15)
            : Math.max(
                12,
                upperY - 7 - (
                  index > 0 &&
                  Math.abs(
                    upperY - Math.min(y(steps[index - 1]!.start), y(steps[index - 1]!.end)),
                  ) < 14
                    ? 13
                    : 0
                ),
              );
          const labelLines = Array.from(step.label).reduce<string[]>((lines, character) => {
            const currentLine = lines[lines.length - 1];
            if (!currentLine || Array.from(currentLine).length >= (steps.length > 7 ? 4 : 6)) {
              lines.push(character);
            } else {
              lines[lines.length - 1] = `${currentLine}${character}`;
            }
            return lines;
          }, []);
          return (
            <g key={step.key}>
              {index < steps.length - 1 ? (
                <line
                  className={styles.connector}
                  x1={x + barWidth}
                  x2={PLOT_LEFT + slotWidth * (index + 1) + (slotWidth - barWidth) / 2}
                  y1={y(step.end)}
                  y2={y(step.end)}
                />
              ) : null}
              <rect
                className={`${styles.bar} ${step.total ? styles.total : positive ? styles.increase : styles.decrease}`}
                x={x}
                y={barY}
                width={barWidth}
                height={height}
              />
              <text className={styles.valueLabel} x={x + barWidth / 2} y={valueY} textAnchor="middle">
                {step.total ? formatVisibleValue(step.value) : `${step.value > 0 ? "+" : ""}${formatVisibleValue(step.value)}`}
              </text>
              <text className={styles.categoryLabel} x={x + barWidth / 2} y={PLOT_BOTTOM + 20} textAnchor="middle">
                {labelLines.map((line, lineIndex) => (
                  <tspan key={lineIndex} x={x + barWidth / 2} dy={lineIndex === 0 ? 0 : 14}>{line}</tspan>
                ))}
              </text>
            </g>
          );
        })}
        <text className={styles.unitLabel} x={PLOT_LEFT} y={VIEW_HEIGHT - 4}>（{unitName}）</text>
      </svg>
      <div
        className={styles.mobileChart}
        role="img"
        aria-label={description}
      >
        <div className={styles.mobileAxisHeading}>
          <span>金額（{unitName}）</span>
          <span>共通の0基準</span>
        </div>
        <ol className={styles.mobileSteps}>
          {steps.map((step, index) => {
            const startPosition = mobilePosition(step.start);
            const endPosition = mobilePosition(step.end);
            const left = Math.min(startPosition, endPosition);
            const width = Math.max(Math.abs(endPosition - startPosition), 0.5);
            const positive = step.value >= 0;
            return (
              <li className={styles.mobileStep} key={step.key}>
                <div className={styles.mobileStepHeading}>
                  <span className={styles.mobileStepLabel}>{step.label}</span>
                  <span className={styles.mobileStepValue}>
                    {step.total
                      ? formatVisibleValue(step.value)
                      : `${step.value > 0 ? "+" : ""}${formatVisibleValue(step.value)}`}
                  </span>
                </div>
                <div className={styles.mobileTrack}>
                  <span
                    className={styles.mobileZeroLine}
                    style={{ left: `${mobilePosition(0)}%` }}
                  />
                  <span
                    className={`${styles.mobileBar} ${step.total ? styles.total : positive ? styles.increase : styles.decrease}`}
                    style={{ left: `${left}%`, width: `${width}%` }}
                  />
                  {index < steps.length - 1 ? (
                    <span
                      className={styles.mobileConnector}
                      style={{ left: `${endPosition}%` }}
                    />
                  ) : null}
                </div>
              </li>
            );
          })}
        </ol>
      </div>
      <figcaption className={styles.caption}>
        棒の差額は決算短信の開示科目を区間別に示します。内訳が確認できない区間は差額をまとめて表示します。「持分関連」は持分法損益と非支配持分への利益配分をまとめています。
      </figcaption>
      <div className={styles.visuallyHidden}>
        <table>
          <caption>{summary.period.label} 当期ウォーターフォール、単位: {unitName}</caption>
          <thead>
            <tr><th scope="col">棒の種類</th><th scope="col">指標</th><th scope="col">金額</th></tr>
          </thead>
          <tbody>
            {steps.map((step) => (
              <tr key={step.key}>
                <th scope="row">{step.total ? "合計" : step.group}</th>
                <td>{step.label}</td>
                <td>{formatAmount(step.value, unit, { signDisplay: step.total ? "auto" : "always" })}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  );
}
