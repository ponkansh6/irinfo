import { formatMetricValue, YearChange } from "./metric-value";
import type { EarningsSummary } from "@/lib/data/schema";
import styles from "./earnings-snapshot.module.css";

const preferredKeys = [
  "operatingRevenue",
  "revenue",
  "operatingIncome",
  "adjustedOperatingIncome",
  "netIncomeAttributableToOwners",
];

export function EarningsSnapshot({ summary, chartKeys }: {
  summary: EarningsSummary;
  chartKeys: readonly string[];
}) {
  const metrics = [...summary.metrics]
    .sort((a, b) => {
      const ai = preferredKeys.indexOf(a.key);
      const bi = preferredKeys.indexOf(b.key);
      return (ai < 0 ? preferredKeys.length : ai) - (bi < 0 ? preferredKeys.length : bi);
    })
    .filter((metric) => metric.value != null && Number.isFinite(metric.value))
    // 営業利益と調整後営業利益が両方ある場合も利益枠は1つに絞り、帰属利益を落とさない
    .filter((metric, _index, all) =>
      metric.key !== "adjustedOperatingIncome" ||
      !all.some((candidate) => candidate.key === "operatingIncome"))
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
            <dt>
              {chartKeys.includes(metric.key) ? (
                <a href={`#${metric.key}-chart`} aria-label={`${metric.label}の業績グラフへ`}>
                  {metric.label}
                  <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
                    <path d="M2 2v12h12M5 10V7m4 3V3m4 7V5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </a>
              ) : metric.label}
            </dt>
            <dd className={styles.value}>
              {formatMetricValue(metric)}
            </dd>
            <dd className={styles.change}>
              <YearChange metric={metric} />
            </dd>
          </div>
        ))}
      </dl>
      {metrics.some((m) => m.yoyPercent === null && m.previousValue != null && m.unit !== "%") && (
        <p className={styles.period}>増減率の記載がない指標は、前年同期との差額を表示しています。</p>
      )}
    </section>
  );
}
