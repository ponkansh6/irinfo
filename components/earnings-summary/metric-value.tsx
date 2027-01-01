import type { FinancialMetric } from "@/lib/data/schema";
import styles from "./metric-value.module.css";

const amount = new Intl.NumberFormat("ja-JP", { maximumFractionDigits: 1 });

export function formatMetricValue({ value, unit }: Pick<FinancialMetric, "value" | "unit">) {
  if (value == null) return "—";
  return unit === "百万円"
    ? `${amount.format(value / 100)}億円`
    : `${amount.format(value)}${unit}`;
}

type ChangeMetric = Pick<FinancialMetric, "value" | "previousValue" | "yoyPercent" | "unit">;

export function YearChange({ metric }: { metric?: ChangeMetric }) {
  if (metric?.value == null) return <>—</>;
  const { value, previousValue, yoyPercent, unit } = metric;
  const delta = yoyPercent === null && previousValue != null && unit !== "%" ? value - previousValue : null;
  const change = yoyPercent ?? delta;
  if (change == null) return <>—</>;
  const direction = change > 0 ? "up" : change < 0 ? "down" : "flat";
  return (
    <span className={styles[direction]} title={delta != null ? "前年同期との差額" : undefined}>
      {change > 0 ? "↑ " : change < 0 ? "↓ " : "± "}
      {delta != null ? formatMetricValue({ value: Math.abs(delta), unit }) : `${Math.abs(change).toFixed(1)}%`}
    </span>
  );
}
