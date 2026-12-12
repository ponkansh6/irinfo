import type { EarningsSummary } from "@/lib/data/schema";
import styles from "./earnings-snapshot.module.css";

const preferredKeys = [
  "operatingRevenue",
  "revenue",
  "operatingIncome",
  "netIncomeAttributableToOwners",
];

function formatValue(value: number, unit: string) {
  const displayValue = unit === "百万円" ? value / 100 : value;
  const displayUnit = unit === "百万円" ? "億円" : unit;
  const amount = new Intl.NumberFormat("ja-JP", {
    maximumFractionDigits: 1,
  }).format(displayValue);
  return `${amount}${displayUnit}`;
}

export function EarningsSnapshot({ summary }: { summary: EarningsSummary }) {
  const metrics = [...summary.metrics]
    .sort((a, b) => {
      const ai = preferredKeys.indexOf(a.key);
      const bi = preferredKeys.indexOf(b.key);
      return (ai < 0 ? preferredKeys.length : ai) - (bi < 0 ? preferredKeys.length : bi);
    })
    .filter((metric) => metric.value != null)
    .slice(0, 3);

  return (
    <section className={styles.snapshot} aria-labelledby="earnings-snapshot-heading">
      <div className={styles.headingRow}>
        <div>
          <h2 id="earnings-snapshot-heading">業績サマリー</h2>
          <p className={styles.period}>
            {summary.period.label}{summary.period.isCumulative ? " 累計" : ""}
          </p>
        </div>
        <span>前年同期比</span>
      </div>
      <dl className={styles.metrics}>
        {metrics.map((metric) => (
          <div className={styles.metric} key={metric.key}>
            <dt>{metric.label}</dt>
            <dd className={styles.value}>
              {formatValue(metric.value!, metric.unit)}
            </dd>
            <dd className={styles.change}>
              {metric.yoyPercent == null ? (
                "—"
              ) : (
                <span className={metric.yoyPercent < 0 ? styles.down : styles.up}>
                  {metric.yoyPercent > 0 ? "↑ " : metric.yoyPercent < 0 ? "↓ " : "± "}
                  {Math.abs(metric.yoyPercent).toFixed(1)}%
                </span>
              )}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
