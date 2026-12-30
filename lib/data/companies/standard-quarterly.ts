import { buildQuarterlyMovingAverageSeries, fy2024To2026Q2Chart, getQuarterlySeries, quarterPeriodIds, type CumulativeRecord, type QuarterlyConfig, type QuarterlyMetricKey } from "@/lib/data/quarterly";

export function buildStandardQuarterly(records: readonly CumulativeRecord[], periodIds: readonly string[], metricKeys: readonly QuarterlyMetricKey[] = ["operatingRevenue", "operatingIncome", "netIncomeAttributableToOwners"]) {
  const config: QuarterlyConfig<string> = {
    periodIds: quarterPeriodIds,
    metricKeys,
    metricLabels: { operatingRevenue: "売上収益", operatingIncome: "営業利益", netIncomeAttributableToOwners: "親会社の所有者に帰属する四半期利益" },
    labelFor: (id) => id.replace(/^fy(\d+)-q([1-4])$/, "$1年度Q$2"),
    previousCumulativePeriodId: (id) => {
      const match = /^fy(\d+)-q([1-4])$/.exec(id);
      return !match || match[2] === "1" ? null : `fy${match[1]}-q${Number(match[2]) - 1}`;
    },
    chart: fy2024To2026Q2Chart,
    latestNote: fy2024To2026Q2Chart.latestNote,
  };
  const history = getQuarterlySeries(records, { ...config, periodIds });
  const series = getQuarterlySeries(records, config);
  return {
    series,
    movingAverage: buildQuarterlyMovingAverageSeries(history, series),
    comparisonMovingAverage: buildQuarterlyMovingAverageSeries(history, history),
  };
}
