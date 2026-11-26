import type { ComparisonMetric } from "@/lib/data/schema";
import {
  formatAmount,
  formatPercent,
  formatYoyPercent,
} from "@/lib/format/number";
import styles from "./metric-chart.module.css";

type MetricChartProps = {
  metric: ComparisonMetric;
};

const VIEW_WIDTH = 320;
const BASELINE_Y = 120;
const TOP_Y = 20;
const MAX_BAR_HEIGHT = BASELINE_Y - TOP_Y;

export function getBarHeights(previousValue: number, currentValue: number) {
  const maximum = Math.max(previousValue, currentValue);
  const scale = maximum > 0 ? MAX_BAR_HEIGHT / (maximum * 1.1) : 0;
  return {
    previousHeight: previousValue * scale,
    currentHeight: currentValue * scale,
  };
}

export function MetricChart({ metric }: MetricChartProps) {
  const { previousHeight, currentHeight } = getBarHeights(
    metric.previousValue,
    metric.value,
  );
  const formatValue = (value: number) =>
    metric.unit === "%" ? formatPercent(value) : formatAmount(value, metric.unit);

  return (
    <figure className={styles.figure}>
      <h3 className={styles.title}>{metric.label}</h3>
      <svg
        className={styles.chart}
        viewBox={`0 0 ${VIEW_WIDTH} 160`}
        aria-hidden="true"
        focusable="false"
      >
        <line
          className={styles.guide}
          x1="0"
          x2={VIEW_WIDTH}
          y1={TOP_Y}
          y2={TOP_Y}
        />
        <rect
          className={styles.previousBar}
          x="70"
          y={BASELINE_Y - previousHeight}
          width="60"
          height={previousHeight}
          rx="3"
        />
        <rect
          className={styles.currentBar}
          x="190"
          y={BASELINE_Y - currentHeight}
          width="60"
          height={currentHeight}
          rx="3"
        />
        <line
          className={styles.baseline}
          x1="0"
          x2={VIEW_WIDTH}
          y1={BASELINE_Y}
          y2={BASELINE_Y}
        />
      </svg>
      <figcaption className={styles.caption}>
        {metric.label}（単位: {metric.unit}）・各グラフは0起点の独立尺度
      </figcaption>
      <dl className={styles.values}>
        <div className={styles.valueRow}>
          <dt>前年同期</dt>
          <dd>{formatValue(metric.previousValue)}</dd>
        </div>
        <div className={styles.valueRow}>
          <dt>当期</dt>
          <dd>{formatValue(metric.value)}</dd>
        </div>
        <div className={styles.valueRow}>
          <dt>前年同期比</dt>
          <dd>{formatYoyPercent(metric.yoyPercent)}</dd>
        </div>
      </dl>
    </figure>
  );
}
