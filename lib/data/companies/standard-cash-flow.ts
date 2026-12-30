import { buildFcfMovingAverageSeries, buildFcfSeries, fy2024To2026Q2Chart, quarterPeriodIds, type CumulativeCashFlowValues } from "@/lib/data/quarterly";
import type { SourceRef } from "@/lib/data/schema";

export function buildStandardCashFlow(
  periods: readonly { periodId: string; source: SourceRef; operatingCashFlow: number; investingCashFlow: number; capitalExpenditures: number }[],
) {
  const cashFlowValues: Record<string, CumulativeCashFlowValues> = Object.fromEntries(periods.map(({ periodId, operatingCashFlow, investingCashFlow, capitalExpenditures }) => [periodId, { operatingCashFlow, investingCashFlow, capitalExpenditures }]));
  const sources = Object.fromEntries(periods.map(({ periodId, source }) => [periodId, source]));
  const fcf = (periodIds: readonly string[]) => buildFcfSeries({
    periodIds, cashFlowValues, sources,
    labelFor: (id) => id.replace(/^fy(\d+)-q([1-4])$/, "$1年度Q$2"),
    note: "営業活動によるCFから有形固定資産及び無形資産の取得支出を差し引いた値。",
    chart: fy2024To2026Q2Chart, latestNote: fy2024To2026Q2Chart.latestNote,
  });
  const history = fcf(periods.map(({ periodId }) => periodId));
  const series = fcf(quarterPeriodIds);
  return { series, movingAverage: buildFcfMovingAverageSeries(history.points, series.points), comparisonMovingAverage: buildFcfMovingAverageSeries(history.points, history.points) };
}
