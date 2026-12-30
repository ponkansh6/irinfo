import type { CompanyFcf } from "@/lib/data/companies/company-fcf";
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
  NonGaapOperatingIncome,
} from "@/lib/data/quarterly";
import type { SegmentCompositionView } from "@/lib/data/segment-composition";
import { expenseDisplayPoints } from "@/lib/data/expense-display";
import { hasValidQuarterlyPoints } from "@/lib/data/quarterly";
import styles from "./earnings-summary.module.css";

type ChartContext = {
  heading: string;
  warning?: string;
  methodology?: string;
};

function ChartGroupHeading({ id, heading, warning, methodology }: ChartContext & { id: string }) {
  return (
    <div className={styles.segmentQuarterlyContext}>
      <h3 id={id}>{heading}</h3>
      {warning || methodology ? (
        <details className={styles.description}>
          <summary>算出方法と補足</summary>
          {warning && <p className={styles.segmentQuarterlyWarning}>{warning}</p>}
          {methodology && <p>{methodology}</p>}
        </details>
      ) : null}
    </div>
  );
}

type EarningsSummaryViewProps = {
  summary: EarningsSummary;
  quarterlySeries: readonly QuarterlySeries<string>[];
  adjustedOperating?: { series: readonly QuarterlyChartSeries<string>[]; movingAverageSeries: readonly QuarterlyChartMovingAverageSeries<string>[] };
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
  capitalContext?: ChartContext;
  earningsAdjustmentQuarterlyContext?: ChartContext;
  segmentQuarterlyContext?: ChartContext;
  expenseQuarterlyContext?: ChartContext;
  fcfMovingAveragePoints?: readonly FcfMovingAveragePoint<string>[];
  companyFcf?: CompanyFcf;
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
  quarterlySeries,
  adjustedOperating,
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
  companyFcf,
  movingAverageSources = [],
  nonGaapOperatingIncome,
  segmentComposition,
  description,
}: EarningsSummaryViewProps) {
  const segmentCharts = segmentQuarterlySeries.filter(hasValidQuarterlyPoints).map((item) => {
    const average = segmentQuarterlyMovingAverageSeries.find(({ key }) => key === item.key);
    return (
      <QuarterlyChart
        key={item.key}
        series={item}
        movingAveragePoints={average?.points}
        movingAverageScopeNote={average?.scopeNote}
        includeMethodology={!segmentQuarterlyContext}
      />
    );
  });
  const expenseCharts = expenseQuarterlySeries.filter(hasValidQuarterlyPoints).map((item) => {
    const average = expenseQuarterlyMovingAverageSeries.find(({ key }) => key === item.key)?.points;
    return (
      <QuarterlyChart
        key={item.key}
        series={{ ...item, points: expenseDisplayPoints(item.points) }}
        movingAveragePoints={average ? expenseDisplayPoints(average) : undefined}
        includeMethodology
      />
    );
  });
  const earningsAdjustmentCharts = earningsAdjustmentQuarterlySeries.filter(hasValidQuarterlyPoints).map((item) => {
    const average = earningsAdjustmentQuarterlyMovingAverageSeries.find(({ key }) => key === item.key)?.points;
    const isFinanceNet = item.key === "earnings-adjustment-finance-net";
    const isIncomeTax = item.key === "earnings-adjustment-income-tax";
    const isAdjustedInterest = item.key.endsWith("-adjusted-interest-estimate");
    const display = isFinanceNet || isIncomeTax || isAdjustedInterest;
    const series = display
      ? {
          ...item,
          label: isFinanceNet ? "純金融費用（金融費用−金融収益）" : item.label,
          note: isFinanceNet
            ? "累計値の差し引きで算出。純金融費用（金融費用−金融収益）で、費用超過は正、収益超過は負です。総額の金融費用ではありません。"
            : isIncomeTax
              ? "累計値の差し引きで算出。法人税等の費用は正、税還付・税効果による戻入は負です。"
              : item.note,
          points: expenseDisplayPoints(item.points),
        }
      : item;
    return (
      <QuarterlyChart
        key={item.key}
        series={series}
        movingAveragePoints={average ? (display ? expenseDisplayPoints(average) : average) : undefined}
        includeMethodology={display}
      />
    );
  });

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
        {quarterlySeries.flatMap((item) => [
          // 調整後営業利益は帰属利益の直前に一度だけ描画し、売上→調整後→帰属の順にする
          ...(item.key === "netIncomeAttributableToOwners" && adjustedOperating
            ? adjustedOperating.series.map((adjusted) => (
                <QuarterlyChart key={adjusted.key} series={adjusted} movingAveragePoints={adjustedOperating.movingAverageSeries.find(({ key }) => key === adjusted.key)?.points} />
              ))
            : []),
          <QuarterlyChart
            key={item.key}
            series={item}
            movingAveragePoints={
              quarterlyMovingAverageSeries.find(({ key }) => key === item.key)?.points
            }
            nonGaap={item.key === "operatingIncome" ? nonGaapOperatingIncome : undefined}
          />,
        ])}
        {!quarterlySeries.some((item) => item.key === "netIncomeAttributableToOwners") && adjustedOperating?.series.map((item) => (
          <QuarterlyChart key={item.key} series={item} movingAveragePoints={adjustedOperating.movingAverageSeries.find(({ key }) => key === item.key)?.points} />
        ))}
        {ebitda?.series.map((item) => (
          <QuarterlyChart
            key={item.key}
            series={item}
            movingAveragePoints={ebitda.movingAverageSeries.find(({ key }) => key === item.key)?.points}
          />
        ))}
        {segmentCharts.length > 0 ? (
          segmentQuarterlyContext ? (
            <section
              aria-labelledby="segment-quarterly-heading"
              className={styles.segmentQuarterlyGroup}
            >
              <ChartGroupHeading
                id="segment-quarterly-heading"
                {...segmentQuarterlyContext}
              />
              <div className={styles.segmentQuarterlyCharts}>{segmentCharts}</div>
            </section>
          ) : segmentCharts
        ) : null}
        <SegmentBandChart composition={segmentComposition} />
        {expenseCharts.length > 0 ? (
          <section aria-labelledby="expense-quarterly-heading" className={styles.segmentQuarterlyGroup}>
            <ChartGroupHeading
              id="expense-quarterly-heading"
              {...(expenseQuarterlyContext ?? { heading: "営業費用の四半期推移" })}
            />
            <div className={styles.segmentQuarterlyCharts}>{expenseCharts}</div>
          </section>
        ) : null}
        {earningsAdjustmentCharts.length > 0 ? (
          <section
            aria-labelledby="earnings-adjustment-quarterly-heading"
            className={styles.segmentQuarterlyGroup}
          >
            <ChartGroupHeading
              id="earnings-adjustment-quarterly-heading"
              {...(earningsAdjustmentQuarterlyContext ?? { heading: "純金融費用・法人税等の四半期推移" })}
            />
            <div className={styles.segmentQuarterlyCharts}>{earningsAdjustmentCharts}</div>
          </section>
        ) : null}
        <ProfitWaterfallChart summary={summary} />
        {capitalQuarterlySeries.some(hasValidQuarterlyPoints) ? (
          <section aria-labelledby="capital-quarterly-heading" className={styles.segmentQuarterlyGroup}>
            <ChartGroupHeading
              id="capital-quarterly-heading"
              {...(capitalContext ?? { heading: "投下資本の内訳" })}
            />
            <div className={styles.segmentQuarterlyCharts}>
              {capitalQuarterlySeries.filter(hasValidQuarterlyPoints).map((item) => (
                <QuarterlyChart key={item.key} series={item} includeMethodology={false} />
              ))}
            </div>
          </section>
        ) : null}
        <FcfChart
          series={fcfSeries}
          movingAveragePoints={fcfMovingAveragePoints}
          companyFcf={companyFcf}
        />
      </div>
      <div className="sourceList">
        <SourceList
          sources={[
            ...quarterlySeries.flatMap((series) => series.sources),
            ...(adjustedOperating?.series.flatMap((series) => series.sources ?? []) ?? []),
            ...(ebitda?.series.flatMap((series) => series.sources ?? []) ?? []),
            ...segmentQuarterlySeries.flatMap((series) => series.sources ?? []),
            ...segmentQuarterlySeries.flatMap((series) => series.segmentOverview?.sources ?? []),
            ...expenseQuarterlySeries.flatMap((series) => series.sources ?? []),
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
