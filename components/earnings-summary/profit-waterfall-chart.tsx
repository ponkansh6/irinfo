import { useId } from "react";
import type { EarningsSummary, FinancialMetric } from "@/lib/data/schema";
import { formatAmount } from "@/lib/format/number";
import {
  formatCompactTick,
  formatTick,
  getQuarterlyAxisScale,
} from "@/components/metric-chart/quarterly-axis";
import styles from "./profit-waterfall-chart.module.css";

type ProfitWaterfallChartProps = {
  summary: EarningsSummary;
};

type ProfitStage = "operating" | "attributable";

type WaterfallStep = {
  key: string;
  label: string;
  value: number;
  start: number;
  end: number;
  total: boolean;
  group: string;
};

const VIEW_WIDTH = 720;
const VIEW_HEIGHT = 332;
const PLOT_LEFT = 74;
const PLOT_RIGHT = 690;
const PLOT_TOP = 38;
const PLOT_BOTTOM = 222;
const BAR_WIDTH = 52;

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
  startMetric: FinancialMetric,
  endMetric: FinancialMetric,
  group: WaterfallStep["group"],
): WaterfallStep[] {
  const changes = items?.length
    ? items
    : [{
        label: `${startMetric.label}から${endMetric.label}への増減`,
        value: endMetric.value! - startMetric.value!,
      }];
  let currentValue = startMetric.value!;

  return changes.map((change, index) => {
    const start = currentValue;
    currentValue += change.value;
    return {
      key: `change-${index}`,
      label: change.label,
      value: change.value,
      start,
      end: currentValue,
      total: false,
      group,
    };
  });
}

/** group が指定された原項目を、初出順を保って表示用グループへ集約する。 */
function aggregateItems(
  items: Array<{ label: string; value: number; group?: string }> | undefined,
): Array<{ label: string; value: number }> | undefined {
  if (!items?.some((item) => item.group)) return items;
  const groups = new Map<string, number>();
  for (const item of items) {
    const label = item.group ?? item.label;
    groups.set(label, (groups.get(label) ?? 0) + item.value);
  }
  return [...groups].map(([label, value]) => ({ label, value }));
}

function ProfitWaterfallFigure({
  summary,
  stage,
}: ProfitWaterfallChartProps & { stage: ProfitStage }) {
  const id = useId();
  // 中間利益は profitBreakdown.basisKey で1回だけ解決し、欠測時に別指標へ切り替えない
  const basisKey = summary.profitBreakdown?.basisKey ?? "operatingIncome";
  const basisMetric = findMetric(summary, basisKey);
  const basisLabel = basisMetric?.label
    ?? (basisKey === "adjustedOperatingIncome" ? "調整後営業利益" : "営業利益");
  const startMetric = findMetric(
    summary,
    stage === "operating" ? "operatingRevenue" : basisKey,
  );
  const endMetric = findMetric(
    summary,
    stage === "operating" ? basisKey : "netIncomeAttributableToOwners",
  );
  const title = stage === "operating"
    ? `当期の収益から${basisLabel}まで`
    : `当期の${basisLabel}から帰属利益まで`;

  if (
    !startMetric || !endMetric ||
    startMetric.value === null || endMetric.value === null ||
    !Number.isFinite(startMetric.value) || !Number.isFinite(endMetric.value) ||
    startMetric.unit !== endMetric.unit || startMetric.unit === "%"
  ) {
    return (
      <figure id={stage === "operating" ? "profit-waterfall-operating-chart" : "profit-waterfall-attributable-chart"} className={styles.figure}>
        <h3 className={styles.title}>{title}</h3>
        <p className={styles.empty}>{basisLabel}を含む必要な当期の財務データが揃っていません。</p>
      </figure>
    );
  }

  const unit = startMetric.unit;
  const breakdown = summary.profitBreakdown;
  const candidateItems = breakdown?.unit === unit
    ? breakdown[stage]
    : undefined;
  const difference = endMetric.value - startMetric.value;
  const itemsSum = candidateItems?.length
    ? candidateItems.reduce((sum, item) => sum + item.value, 0)
    : undefined;
  const itemsWithinRounding = Boolean(candidateItems?.length) &&
    candidateItems!.every((item) => Number.isFinite(item.value)) &&
    itemsSum !== undefined &&
    Math.abs(itemsSum - difference) <= 1;
  const items = itemsWithinRounding ? candidateItems : undefined;
  const hasRoundingDifference = itemsWithinRounding && itemsSum !== difference;
  const chartItems = aggregateItems(items);
  const isAggregated = Boolean(items && chartItems && chartItems.length !== items.length);
  const caption = !items
    ? "内訳がないため、区間差額をまとめて表示しています。"
    : hasRoundingDifference
      ? "内訳の合計は四捨五入により区間差額と1百万円差があります。"
      : isAggregated
        ? `図では${chartItems!.map((item) => item.label).join("、")}にまとめ、表には全${items.length}項目を表示しています。`
        : stage === "attributable" && items.some((item) => item.label === "持分関連")
          ? "「持分関連」は持分法損益と非支配持分への利益配分の合計です。"
          : null;
  const group = stage === "operating" ? `収益→${basisLabel}` : `${basisLabel}→帰属利益`;
  const totalStep = (key: string, metric: FinancialMetric): WaterfallStep => ({
    key,
    label: metric.label,
    value: metric.value!,
    start: 0,
    end: metric.value!,
    total: true,
    group: "合計",
  });
  const steps: WaterfallStep[] = [
    totalStep("start-total", startMetric),
    ...buildBridgeSteps(chartItems, startMetric, endMetric, group),
    totalStep("end-total", endMetric),
  ];
  // 表は集約せず原項目をそのまま示す
  const tableSteps: WaterfallStep[] = [
    totalStep("start-total", startMetric),
    ...buildBridgeSteps(items, startMetric, endMetric, group),
    totalStep("end-total", endMetric),
  ];
  const { lowerBound, upperBound, ticks } = getQuarterlyAxisScale([
    0,
    ...steps.flatMap((step) => [step.start, step.end]),
  ]);
  const y = (value: number) => yOf(value, lowerBound, upperBound);
  const zeroY = y(0);
  const unitName = unit;
  const description = `${summary.period.label}の${title}を表示します。${chartItems
    ? `中間の変動は${chartItems.map((item) => item.label).join("、")}です。${isAggregated ? `表には全${items!.length}項目を表示しています。` : ""}`
    : "中間の変動は区間差額で表示しています。"}始点と終点はゼロ基準の合計棒です。単位は${unitName}です。`;
  const mobileScale = upperBound - lowerBound;
  const mobilePosition = (value: number) => ((value - lowerBound) / mobileScale) * 100;

  return (
    <figure id={stage === "operating" ? "profit-waterfall-operating-chart" : "profit-waterfall-attributable-chart"} className={styles.figure}>
      <h3 className={styles.title}>{title}</h3>
      <p className={styles.period}>{summary.period.label}{summary.period.isCumulative ? "（累計）" : ""}</p>
      <svg
        className={`${styles.chart} ${styles.desktopChart}`}
        viewBox={`0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`}
        role="img"
        aria-labelledby={`${id}-title ${id}-description`}
      >
        <title id={`${id}-title`}>{title}</title>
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
          const priorStep = steps[index - 1];
          const priorUpperY = priorStep
            ? Math.min(y(priorStep.start), y(priorStep.end))
            : undefined;
          const valueY = step.total && step.value < 0
            ? Math.min(PLOT_BOTTOM + 8, upperY + height + 15)
            : Math.max(12, upperY - 7 - (
                priorUpperY !== undefined && Math.abs(upperY - priorUpperY) < 14 ? 13 : 0
              ));
          const labelLines = Array.from(step.label).reduce<string[]>((lines, character) => {
            const currentLine = lines[lines.length - 1];
            if (!currentLine || Array.from(currentLine).length >= 6) {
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
      <div className={styles.mobileChart} role="img" aria-label={description}>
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
                  <span className={styles.mobileZeroLine} style={{ left: `${mobilePosition(0)}%` }} />
                  <span
                    className={`${styles.mobileBar} ${step.total ? styles.total : positive ? styles.increase : styles.decrease}`}
                    style={{ left: `${left}%`, width: `${width}%` }}
                  />
                  {index < steps.length - 1 ? (
                    <span className={styles.mobileConnector} style={{ left: `${endPosition}%` }} />
                  ) : null}
                </div>
              </li>
            );
          })}
        </ol>
      </div>
      {caption ? <figcaption className={styles.caption}>{caption}</figcaption> : null}
      <div className={styles.visuallyHidden}>
        <table>
          <caption>{summary.period.label} {title}、単位: {unitName}</caption>
          <thead>
            <tr><th scope="col">棒の種類</th><th scope="col">指標</th><th scope="col">金額</th></tr>
          </thead>
          <tbody>
            {tableSteps.map((step) => (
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

export function ProfitWaterfallChart({ summary }: ProfitWaterfallChartProps) {
  return (
    <>
      <ProfitWaterfallFigure summary={summary} stage="operating" />
      <ProfitWaterfallFigure summary={summary} stage="attributable" />
    </>
  );
}
