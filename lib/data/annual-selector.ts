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

export type AnnualMetric = {
  key: AnnualMetricKey;
  series: AnnualSeries;
};

export function availableAnnualMetrics(
  financials: Partial<AnnualFinancialSeries>,
  personnel?: AnnualSeries,
): AnnualMetric[] {
  return annualMetricKeys.flatMap((key) => {
    const series = key === "personnel" ? personnel : financials[key];
    return series?.points.some((point) => point.value !== null) ? [{ key, series }] : [];
  });
}
