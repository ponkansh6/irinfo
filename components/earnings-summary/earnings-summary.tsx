import { SourceList } from "@/components/source-citation/source-list";
import { QuarterlyChart } from "@/components/metric-chart/quarterly-chart";
import { FcfChart } from "@/components/metric-chart/fcf-chart";
import { SegmentBandChart } from "@/components/metric-chart/segment-band-chart";
import { ProfitWaterfallChart } from "@/components/earnings-summary/profit-waterfall-chart";
import type { EarningsSummary, SourceRef } from "@/lib/data/schema";
import type {
  QuarterlySeries,
  FcfSeries,
  QuarterlyMovingAverageSeries,
  QuarterlyChartMovingAverageSeries,
  QuarterlyChartSeries,
  FcfMovingAveragePoint,
  FcfFinancialAdjustmentScope,
} from "@/lib/data/quarterly";
import type { SegmentCompositionView } from "@/lib/data/segment-composition";
import styles from "./earnings-summary.module.css";

type EarningsSummaryViewProps = {
  summary: EarningsSummary;
  quarterlySeries: readonly QuarterlySeries<string>[];
  fcfSeries: FcfSeries<string>;
  quarterlyMovingAverageSeries?: readonly QuarterlyMovingAverageSeries<string>[];
  segmentQuarterlySeries?: readonly QuarterlyChartSeries<string>[];
  segmentQuarterlyMovingAverageSeries?: readonly QuarterlyChartMovingAverageSeries<string>[];
  segmentQuarterlyContext?: {
    heading: string;
    warning: string;
    methodology: string;
  };
  fcfMovingAveragePoints?: readonly FcfMovingAveragePoint<string>[];
  fcfFinancialAdjustedMovingAveragePoints?: readonly FcfMovingAveragePoint<string>[];
  fcfReceivablesFinancialAdjustedMovingAveragePoints?: readonly FcfMovingAveragePoint<string>[];
  fcfFinancialAdjustmentScope?: FcfFinancialAdjustmentScope;
  movingAverageSources?: readonly SourceRef[];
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
  quarterlyMovingAverageSeries = [],
  segmentQuarterlySeries = [],
  segmentQuarterlyMovingAverageSeries = [],
  segmentQuarterlyContext,
  fcfMovingAveragePoints = [],
  fcfFinancialAdjustedMovingAveragePoints,
  fcfReceivablesFinancialAdjustedMovingAveragePoints,
  fcfFinancialAdjustmentScope,
  movingAverageSources = [],
  segmentComposition,
  description,
}: EarningsSummaryViewProps) {
  const segmentCharts = segmentQuarterlySeries.map((item) => (
    <QuarterlyChart
      key={item.key}
      series={item}
      movingAveragePoints={
        segmentQuarterlyMovingAverageSeries.find(({ key }) => key === item.key)?.points
      }
      includeMethodology={!segmentQuarterlyContext}
    />
  ));

  return (
    <section aria-labelledby="earnings-summary-heading" className="section">
      <h2 id="earnings-summary-heading" className="sectionTitle">
        業績グラフ
      </h2>
      <details className={styles.description}>
        <summary>対象期間と最新の開示状況</summary>
        <p>
          {description.periodRange} · {description.latestNote}
        </p>
      </details>
      <div className={styles.chartList}>
        {quarterlySeries.map((item) => (
          <QuarterlyChart
            key={item.key}
            series={item}
            movingAveragePoints={
              quarterlyMovingAverageSeries.find(({ key }) => key === item.key)?.points
            }
          />
        ))}
        {segmentQuarterlySeries.length > 0 ? (
          segmentQuarterlyContext ? (
            <section
              aria-labelledby="segment-quarterly-heading"
              className={styles.segmentQuarterlyGroup}
            >
              <div
                className={styles.segmentQuarterlyContext}
              >
                <h3 id="segment-quarterly-heading">{segmentQuarterlyContext.heading}</h3>
                <p className={styles.segmentQuarterlyWarning}>{segmentQuarterlyContext.warning}</p>
                <details className={styles.description}>
                  <summary>算出方法と補足</summary>
                  <p>{segmentQuarterlyContext.methodology}</p>
                </details>
              </div>
              <div className={styles.segmentQuarterlyCharts}>{segmentCharts}</div>
            </section>
          ) : (
            segmentCharts
          )
        ) : null}
        <FcfChart
          series={fcfSeries}
          movingAveragePoints={fcfMovingAveragePoints}
          financialAdjustedMovingAveragePoints={fcfFinancialAdjustedMovingAveragePoints}
          receivablesFinancialAdjustedMovingAveragePoints={fcfReceivablesFinancialAdjustedMovingAveragePoints}
          financialAdjustmentScope={fcfFinancialAdjustmentScope}
        />
        <SegmentBandChart composition={segmentComposition} />
        <ProfitWaterfallChart summary={summary} />
      </div>
      <div className="sourceList">
        <SourceList
          sources={[
            ...quarterlySeries.flatMap((series) => series.sources),
            ...(segmentQuarterlySeries[0]?.sources ?? []),
            ...fcfSeries.sources,
            ...movingAverageSources,
            segmentComposition.source,
            ...summary.sources,
          ]}
        />
      </div>
    </section>
  );
}
