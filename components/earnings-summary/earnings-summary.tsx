import { SourceCitation } from "@/components/source-citation/source-citation";
import { MetricChart } from "@/components/metric-chart/metric-chart";
import { getComparisonMetrics } from "@/lib/data/schema";
import type { EarningsSummary } from "@/lib/data/schema";
import styles from "./earnings-summary.module.css";

type EarningsSummaryViewProps = {
  summary: EarningsSummary;
};

export function EarningsSummaryView({ summary }: EarningsSummaryViewProps) {
  const metrics = getComparisonMetrics(summary);

  return (
    <section aria-labelledby="earnings-summary-heading" className="section">
      <h2 id="earnings-summary-heading" className="sectionTitle">
        決算概要
      </h2>
      <p className={styles.period}>
        {summary.period.label}
        {summary.period.isCumulative ? "（累計）" : ""}
      </p>
      <p className={styles.description}>
        主要3指標の前年同期と当期を比較しています。各グラフは0を起点とした独立尺度です。
      </p>
      <div className={styles.chartList}>
        {metrics.map((metric) => (
          <MetricChart key={metric.key} metric={metric} />
        ))}
      </div>
      <div className="sourceList">
        {summary.sources.map((source) => (
          <SourceCitation key={`${source.url}-${source.retrievedAt}`} source={source} />
        ))}
      </div>
    </section>
  );
}
