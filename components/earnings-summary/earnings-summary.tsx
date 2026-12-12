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
  expenseQuarterlySeries?: readonly QuarterlyChartSeries<string>[];
  expenseQuarterlyMovingAverageSeries?: readonly QuarterlyChartMovingAverageSeries<string>[];
  earningsAdjustmentQuarterlySeries?: readonly QuarterlyChartSeries<string>[];
  earningsAdjustmentQuarterlyMovingAverageSeries?: readonly QuarterlyChartMovingAverageSeries<string>[];
  earningsAdjustmentSources?: readonly SourceRef[];
  capitalQuarterlySeries?: readonly QuarterlyChartSeries<string>[];
  capitalSources?: readonly SourceRef[];
  capitalContext?: {
    heading: string;
    warning: string;
    methodology: string;
  };
  cashQuarterlySeries?: QuarterlyChartSeries<string>;
  cashSources?: readonly SourceRef[];
  cashContext?: {
    warning: string;
    methodology: string;
  };
  earningsAdjustmentQuarterlyContext?: {
    heading: string;
    warning: string;
    methodology: string;
  };
  segmentQuarterlyContext?: {
    heading: string;
    warning: string;
    methodology: string;
  };
  expenseQuarterlyContext?: {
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
  expenseQuarterlySeries = [],
  expenseQuarterlyMovingAverageSeries = [],
  earningsAdjustmentQuarterlySeries = [],
  earningsAdjustmentQuarterlyMovingAverageSeries = [],
  earningsAdjustmentSources = [],
  capitalQuarterlySeries = [],
  capitalSources = [],
  capitalContext,
  cashQuarterlySeries,
  cashSources = [],
  cashContext,
  earningsAdjustmentQuarterlyContext,
  segmentQuarterlyContext,
  expenseQuarterlyContext,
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
  const expenseCharts = expenseQuarterlySeries.map((item) => (
    <QuarterlyChart
      key={item.key}
      series={item}
      movingAveragePoints={
        expenseQuarterlyMovingAverageSeries.find(({ key }) => key === item.key)?.points
      }
      includeMethodology={false}
    />
  ));
  const earningsAdjustmentCharts = earningsAdjustmentQuarterlySeries.map((item) => (
    <QuarterlyChart
      key={item.key}
      series={item}
      movingAveragePoints={
        earningsAdjustmentQuarterlyMovingAverageSeries.find(({ key }) => key === item.key)?.points
      }
      includeMethodology={false}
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
        {capitalQuarterlySeries.length > 0 ? (
          <section aria-labelledby="capital-quarterly-heading" className={styles.segmentQuarterlyGroup}>
            <div className={styles.segmentQuarterlyContext}>
              <h3 id="capital-quarterly-heading">
                {capitalContext?.heading ?? "投下資本の内訳"}
              </h3>
              {capitalContext?.warning ? (
                <p className={styles.segmentQuarterlyWarning}>{capitalContext.warning}</p>
              ) : null}
              {capitalContext?.methodology ? (
                <details className={styles.description}>
                  <summary>算出方法と補足</summary>
                  <p>{capitalContext.methodology}</p>
                </details>
              ) : null}
            </div>
            <div className={styles.segmentQuarterlyCharts}>
              {capitalQuarterlySeries.map((item) => (
                <QuarterlyChart key={item.key} series={item} includeMethodology={false} />
              ))}
            </div>
          </section>
        ) : null}
        {cashQuarterlySeries ? (
          <section
            aria-labelledby="cash-quarterly-heading"
            className={styles.segmentQuarterlyGroup}
          >
            <div className={styles.segmentQuarterlyContext}>
              <h3 id="cash-quarterly-heading">現金等</h3>
              {cashContext?.warning ? (
                <p className={styles.segmentQuarterlyWarning}>{cashContext.warning}</p>
              ) : null}
              {cashContext?.methodology ? (
                <details className={styles.description}>
                  <summary>算出方法と補足</summary>
                  <p>{cashContext.methodology}</p>
                </details>
              ) : null}
            </div>
            <div className={styles.segmentQuarterlyCharts}>
              <QuarterlyChart series={cashQuarterlySeries} includeMethodology={false} />
            </div>
          </section>
        ) : null}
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
        {expenseCharts.length > 0 ? (
          <section aria-labelledby="expense-quarterly-heading" className={styles.segmentQuarterlyGroup}>
            <div className={styles.segmentQuarterlyContext}>
              <h3 id="expense-quarterly-heading">
                {expenseQuarterlyContext?.heading ?? "営業費用の四半期推移"}
              </h3>
              <p className={styles.segmentQuarterlyWarning}>
                {expenseQuarterlyContext?.warning ??
                  "人件費・減価償却費及び除却費・経費を表示しています。2026年度はQ2まで公表済みです。"}
              </p>
              <details className={styles.description}>
                <summary>算出方法と補足</summary>
                <p>
                  {expenseQuarterlyContext?.methodology ??
                    "Q1は累計値、Q2以降は当四半期までの累計値から直前四半期までの累計値を差し引いています。4期MAは連続する四半期単独値の等重み平均です。"}
                </p>
              </details>
            </div>
            <div className={styles.segmentQuarterlyCharts}>{expenseCharts}</div>
          </section>
        ) : null}
        <FcfChart
          series={fcfSeries}
          movingAveragePoints={fcfMovingAveragePoints}
          financialAdjustedMovingAveragePoints={fcfFinancialAdjustedMovingAveragePoints}
          receivablesFinancialAdjustedMovingAveragePoints={fcfReceivablesFinancialAdjustedMovingAveragePoints}
          financialAdjustmentScope={fcfFinancialAdjustmentScope}
        />
        <SegmentBandChart composition={segmentComposition} />
        {earningsAdjustmentCharts.length > 0 ? (
          <section
            aria-labelledby="earnings-adjustment-quarterly-heading"
            className={styles.segmentQuarterlyGroup}
          >
            <div className={styles.segmentQuarterlyContext}>
              <h3 id="earnings-adjustment-quarterly-heading">
                {earningsAdjustmentQuarterlyContext?.heading ?? "金融収益費用・法人税等の四半期推移"}
              </h3>
              {earningsAdjustmentQuarterlyContext?.warning ? (
                <p className={styles.segmentQuarterlyWarning}>
                  {earningsAdjustmentQuarterlyContext.warning}
                </p>
              ) : null}
              {earningsAdjustmentQuarterlyContext?.methodology ? (
                <details className={styles.description}>
                  <summary>算出方法と補足</summary>
                  <p>{earningsAdjustmentQuarterlyContext.methodology}</p>
                </details>
              ) : null}
            </div>
            <div className={styles.segmentQuarterlyCharts}>{earningsAdjustmentCharts}</div>
          </section>
        ) : null}
        <ProfitWaterfallChart summary={summary} />
      </div>
      <div className="sourceList">
        <SourceList
          sources={[
            ...quarterlySeries.flatMap((series) => series.sources),
            ...(segmentQuarterlySeries[0]?.sources ?? []),
            ...(expenseQuarterlySeries[0]?.sources ?? []),
            ...earningsAdjustmentSources,
            ...capitalSources,
            ...cashSources,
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
