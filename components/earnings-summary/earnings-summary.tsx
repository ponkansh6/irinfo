import { SourceList } from "@/components/source-citation/source-list";
import { QuarterlyChart } from "@/components/metric-chart/quarterly-chart";
import { FcfChart } from "@/components/metric-chart/fcf-chart";
import { SegmentBandChart } from "@/components/metric-chart/segment-band-chart";
import { ProfitWaterfallChart } from "@/components/earnings-summary/profit-waterfall-chart";
import type { EarningsSummary } from "@/lib/data/schema";
import type { QuarterlySeries, FcfSeries } from "@/lib/data/quarterly";
import type { SegmentCompositionView } from "@/lib/data/segment-composition";
import styles from "./earnings-summary.module.css";

type EarningsSummaryViewProps = {
  summary: EarningsSummary;
  quarterlySeries: readonly QuarterlySeries<string>[];
  fcfSeries: FcfSeries<string>;
  segmentComposition: SegmentCompositionView<string>;
  description: {
    periodRange: string;
    latestNote: string;
  };
};

export function EarningsSummaryView({
  summary,
  quarterlySeries,
  fcfSeries,
  segmentComposition,
  description,
}: EarningsSummaryViewProps) {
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
        {description.periodRange} {description.latestNote}
      </p>
      <div className={styles.chartList}>
        {quarterlySeries.map((item) => (
          <QuarterlyChart key={item.key} series={item} />
        ))}
        <FcfChart series={fcfSeries} />
        <SegmentBandChart composition={segmentComposition} />
        <ProfitWaterfallChart summary={summary} />
      </div>
      <div className="sourceList">
        <SourceList
          sources={[
            ...quarterlySeries.flatMap((series) => series.sources),
            ...fcfSeries.sources,
            segmentComposition.source,
            ...summary.sources,
          ]}
        />
      </div>
    </section>
  );
}
