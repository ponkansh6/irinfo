import { SourceCitation } from "@/components/source-citation/source-citation";
import { MetricChart } from "@/components/metric-chart/metric-chart";
import { getComparisonSeries } from "@/lib/data/schema";
import type { EarningsSummary } from "@/lib/data/schema";
import { nttFy2024InterimData } from "@/lib/data/companies/ntt";
import styles from "./earnings-summary.module.css";

type EarningsSummaryViewProps = {
  summary: EarningsSummary;
};

export function EarningsSummaryView({ summary }: EarningsSummaryViewProps) {
  const series = getComparisonSeries(summary, nttFy2024InterimData);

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
        主要3指標の2024年度・2025年度・2026年度の各中間期を、0起点の共通尺度で比較しています。
      </p>
      <div className={styles.chartList}>
        {series.map((item) => (
          <MetricChart key={item.key} series={item} />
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
