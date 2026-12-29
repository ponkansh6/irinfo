import type { FinancialMetric } from "@/lib/data/schema";
import styles from "./metric-value.module.css";

const amount = new Intl.NumberFormat("ja-JP", { maximumFractionDigits: 1 });

export function formatMetricValue({ value, unit }: Pick<FinancialMetric, "value" | "unit">) {
  if (value == null) return "—";
  return unit === "百万円"
    ? `${amount.format(value / 100)}億円`
    : `${amount.format(value)}${unit}`;
}

export function YearChange({ percent }: { percent?: number | null }) {
  if (percent == null) return <>—</>;
  const direction = percent > 0 ? "up" : percent < 0 ? "down" : "flat";
  return (
    <span className={styles[direction]}>
      {percent > 0 ? "↑ " : percent < 0 ? "↓ " : "± "}
      {Math.abs(percent).toFixed(1)}%
    </span>
  );
}
