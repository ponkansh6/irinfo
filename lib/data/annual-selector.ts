import { annualMetricKeys, type AnnualMetricKey } from "./annual-metrics";
import type { AnnualFinancialSeries } from "./companies/annual-financials";
import type { AnnualSeries, QuarterlyChartSeries } from "./quarterly";

export function fiscalStartYear(periodId: string, fiscalStart: number) {
  const year = Number(periodId);
  if (!Number.isFinite(year)) throw new Error(`Invalid annual periodId: ${periodId}`);
  return fiscalStart === 1 ? year : year - 1;
}

export function personnelAnnual(expenses: readonly QuarterlyChartSeries[] = []) {
  return expenses.find((series) => series.key.endsWith("-personnel"))?.annual;
}

/** 企業ページ表示用。比較の共通キー（annualMetricKeys）には含めない。 */
export type AnnualMetric = {
  key: AnnualMetricKey | "adjustedOperatingIncome";
  series: AnnualSeries;
};

export function availableAnnualMetrics(
  financials: Partial<AnnualFinancialSeries>,
  personnel?: AnnualSeries,
  adjustedOperating?: AnnualSeries,
): AnnualMetric[] {
  const metrics: AnnualMetric[] = annualMetricKeys.flatMap((key) => {
    const series = key === "personnel" ? personnel : financials[key];
    return series?.points.some((point) => point.value !== null && Number.isFinite(point.value))
      ? [{ key, series }]
      : [];
  });
  if (adjustedOperating?.points.some((point) => point.value !== null && Number.isFinite(point.value))) {
    const revenueIndex = metrics.findIndex(({ key }) => key === "operatingRevenue");
    metrics.splice(revenueIndex + 1, 0, { key: "adjustedOperatingIncome", series: adjustedOperating });
  }
  return metrics;
}
