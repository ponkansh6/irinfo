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
  NonGaapOperatingIncome,
} from "@/lib/data/quarterly";
import type { CompanyAnnualFinancials } from "@/lib/data/companies/annual-financials";
import type { SegmentCompositionView } from "@/lib/data/segment-composition";
import styles from "./earnings-summary.module.css";

type EarningsSummaryViewProps = {
  summary: EarningsSummary;
  annualFinancials?: CompanyAnnualFinancials;
  quarterlySeries: readonly QuarterlySeries<string>[];
  ebitda?: { series: readonly QuarterlyChartSeries<string>[]; movingAverageSeries: readonly QuarterlyChartMovingAverageSeries<string>[] };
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
  earningsAdjustmentQuarterlyContext?: {
    heading: string;
    warning: string;
    methodology: string;
  };
  segmentQuarterlyContext?: {
    heading: string;
    warning?: string;
    methodology?: string;
  };
  expenseQuarterlyContext?: {
    heading: string;
    warning?: string;
    methodology?: string;
  };
  fcfMovingAveragePoints?: readonly FcfMovingAveragePoint<string>[];
  fcfFinancialAdjustedMovingAveragePoints?: readonly FcfMovingAveragePoint<string>[];
  fcfReceivablesFinancialAdjustedMovingAveragePoints?: readonly FcfMovingAveragePoint<string>[];
  fcfFinancialAdjustmentScope?: FcfFinancialAdjustmentScope;
  movingAverageSources?: readonly SourceRef[];
  nonGaapOperatingIncome?: NonGaapOperatingIncome;
  segmentComposition: SegmentCompositionView<string>;
  description: {
    periodRange: string;
    methodology: string;
  };
};

export function EarningsSummaryView({
  summary,
  annualFinancials,
  quarterlySeries,
  ebitda,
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
  earningsAdjustmentQuarterlyContext,
  segmentQuarterlyContext,
  expenseQuarterlyContext,
  fcfMovingAveragePoints = [],
  fcfFinancialAdjustedMovingAveragePoints,
  fcfReceivablesFinancialAdjustedMovingAveragePoints,
  fcfFinancialAdjustmentScope,
  movingAverageSources = [],
  nonGaapOperatingIncome,
  segmentComposition,
  description,
}: EarningsSummaryViewProps) {
  const enrichedQuarterlySeries = quarterlySeries.map((item) => {
    if (item.key === "operatingRevenue" && annualFinancials?.operatingRevenue) {
      return { ...item, annual: annualFinancials.operatingRevenue };
    }
    if (item.key === "operatingIncome" && annualFinancials?.operatingIncome) {
      return { ...item, annual: annualFinancials.operatingIncome };
    }
    if (item.key === "netIncomeAttributableToOwners" && annualFinancials?.netIncomeAttributableToOwners?.points.some((point) => point.value != null)) {
      return { ...item, annual: annualFinancials.netIncomeAttributableToOwners };
    }
    return item;
  });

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
        <summary>対象期間と算出方法</summary>
        <p>
          {description.periodRange} {description.methodology} 4期MAは直近4四半期の単独値の平均です。
        </p>
      </details>
      <div className={styles.chartList}>
        {enrichedQuarterlySeries.map((item) => (
          <QuarterlyChart
            key={item.key}
            series={item}
            movingAveragePoints={
              quarterlyMovingAverageSeries.find(({ key }) => key === item.key)?.points
            }
            nonGaap={item.key === "operatingIncome" ? nonGaapOperatingIncome : undefined}
          />
        ))}
        {ebitda?.series.map((item) => (
          <div key={item.key}>
            <QuarterlyChart series={item} movingAveragePoints={ebitda.movingAverageSeries.find(({ key }) => key === item.key)?.points} />
            <p>{item.note}</p>
          </div>
        ))}
        {segmentQuarterlySeries.length > 0 ? (
          segmentQuarterlyContext ? (
            <section
              aria-labelledby="segment-quarterly-heading"
              className={styles.segmentQuarterlyGroup}
            >
              <div className={styles.segmentQuarterlyContext}>
                <h3 id="segment-quarterly-heading">{segmentQuarterlyContext.heading}</h3>
                {segmentQuarterlyContext.warning ? (
                  <p className={styles.segmentQuarterlyWarning}>{segmentQuarterlyContext.warning}</p>
                ) : null}
                {segmentQuarterlyContext.methodology ? (
                  <details className={styles.description}>
                    <summary>算出方法と補足</summary>
                    <p>{segmentQuarterlyContext.methodology}</p>
                  </details>
                ) : null}
              </div>
              <div className={styles.segmentQuarterlyCharts}>{segmentCharts}</div>
            </section>
          ) : segmentCharts
        ) : null}
        <SegmentBandChart composition={segmentComposition} />
        {annualFinancials?.operatingExpenses ? (
          <QuarterlyChart
            series={{
              key: "annual-operating-expenses",
              label: "営業費用（年間実績）",
              unit: "百万円",
              points: [],
              annual: annualFinancials.operatingExpenses,
              note: "有価証券報告書に基づく年間実績",
              chart: { rangeLabel: `${annualFinancials.operatingExpenses.points[0]?.label ?? ""}〜${annualFinancials.operatingExpenses.points.at(-1)?.label ?? ""}`, latestNote: "有価証券報告書に基づく年間実績", yearGroups: [] },
              latestNote: "有価証券報告書に基づく年間実績",
              sources: [],
            }}
            includeMethodology={false}
          />
        ) : null}
        {expenseCharts.length > 0 ? (
          <section aria-labelledby="expense-quarterly-heading" className={styles.segmentQuarterlyGroup}>
            <div className={styles.segmentQuarterlyContext}>
              <h3 id="expense-quarterly-heading">
                {expenseQuarterlyContext?.heading ?? "営業費用の四半期推移"}
              </h3>
              {expenseQuarterlyContext?.warning ? (
                <p className={styles.segmentQuarterlyWarning}>{expenseQuarterlyContext.warning}</p>
              ) : null}
              {expenseQuarterlyContext?.methodology ? (
                <details className={styles.description}>
                  <summary>算出方法と補足</summary>
                  <p>{expenseQuarterlyContext.methodology}</p>
                </details>
              ) : null}
            </div>
            <div className={styles.segmentQuarterlyCharts}>{expenseCharts}</div>
          </section>
        ) : null}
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
        <FcfChart
          series={fcfSeries}
          movingAveragePoints={fcfMovingAveragePoints}
          financialAdjustedMovingAveragePoints={fcfFinancialAdjustedMovingAveragePoints}
          receivablesFinancialAdjustedMovingAveragePoints={fcfReceivablesFinancialAdjustedMovingAveragePoints}
          financialAdjustmentScope={fcfFinancialAdjustmentScope}
        />
        {annualFinancials?.capitalExpenditures ? (
          <QuarterlyChart
            series={{
              key: "annual-capital-expenditures",
              label: "設備投資額（年間実績）",
              unit: "百万円",
              points: [],
              annual: annualFinancials.capitalExpenditures,
              note: "有価証券報告書に基づく年間実績",
              chart: { rangeLabel: `${annualFinancials.capitalExpenditures.points[0]?.label ?? ""}〜${annualFinancials.capitalExpenditures.points.at(-1)?.label ?? ""}`, latestNote: "有価証券報告書に基づく年間実績", yearGroups: [] },
              latestNote: "有価証券報告書に基づく年間実績",
              sources: [],
            }}
            includeMethodology={false}
          />
        ) : null}
      </div>
      <div className="sourceList">
        <SourceList
          sources={[
            ...quarterlySeries.flatMap((series) => series.sources),
            ...(ebitda?.series.flatMap((series) => series.sources ?? []) ?? []),
            ...(segmentQuarterlySeries[0]?.sources ?? []),
            ...(expenseQuarterlySeries[0]?.sources ?? []),
            ...earningsAdjustmentSources,
            ...capitalSources,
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
