import type { EarningsSummary } from "@/lib/data/schema";
import { formatAmount, formatPercent, formatYoyPercent } from "@/lib/format/number";
import { SourceCitation } from "@/components/source-citation/source-citation";
import styles from "./earnings-summary.module.css";

type EarningsSummaryViewProps = {
  summary: EarningsSummary;
};

export function EarningsSummaryView({ summary }: EarningsSummaryViewProps) {
  const hasMissingYoy = summary.metrics.some(
    (metric) => metric.yoyPercent === null || metric.yoyPercent === undefined,
  );

  return (
    <section aria-labelledby="earnings-summary-heading" className="section">
      <h2 id="earnings-summary-heading" className="sectionTitle">
        決算概要
      </h2>
      <p className={styles.period}>
        {summary.period.label}
        {summary.period.isCumulative ? "（累計）" : ""}
      </p>
      <div className="tableWrap">
        <table className="dataTable">
          <caption>{summary.period.label} の主要指標</caption>
          <thead>
            <tr>
              <th scope="col">指標</th>
              <th scope="col" className="numeric">
                金額・比率
              </th>
              <th scope="col" className="numeric">
                前年同期比
              </th>
            </tr>
          </thead>
          <tbody>
            {summary.metrics.map((metric) => (
              <tr key={metric.key}>
                <th scope="row">{metric.label}</th>
                <td className="numeric">
                  {metric.unit === "%"
                    ? formatPercent(metric.value)
                    : formatAmount(metric.value, metric.unit)}
                </td>
                <td className="numeric">
                  {formatYoyPercent(metric.yoyPercent ?? null)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {hasMissingYoy ? (
        <p className="note">— は未確定値または前年同期比の記載がない項目です。</p>
      ) : null}
      <div className="sourceList">
        {summary.sources.map((source) => (
          <SourceCitation key={`${source.url}-${source.retrievedAt}`} source={source} />
        ))}
      </div>
    </section>
  );
}
