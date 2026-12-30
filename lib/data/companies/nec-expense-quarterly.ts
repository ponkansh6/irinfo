import { buildQuarterlyCompanySeries } from "@/lib/data/build-quarterly-company-series";
import { fy2024To2026Q2Chart } from "@/lib/data/quarterly";
import { necCumulativeRecords } from "./nec-quarterly";

// 連結損益計算書の売上総利益と販管費の累計額（百万円）。
const gross = [187355, 423873, 670853, 1005858, 190170, 423424, 701883, 1060556, 216188, 489251, 761890, 1181296, 268363, 588741];
const sga = [195412, 395925, 597502, 814013, 184086, 377475, 566613, 777424, 183681, 375522, 574921, 805555, 208359, 424224];
const revenue = necCumulativeRecords.filter((record) => record.metricKey === "operatingRevenue");
const periods = revenue.map((record, index) => {
  const quarter = (index % 4 + 1) as 1 | 2 | 3 | 4;
  const cost = record.cumulativeValue - gross[index];
  const priorCost = quarter === 1 ? 0 : revenue[index - 1].cumulativeValue - gross[index - 1];
  return { periodId: record.periodId, fiscalYear: 2023 + Math.floor(index / 4), quarter,
    values: { costOfSales: -(cost - priorCost), sga: -(sga[index] - (quarter === 1 ? 0 : sga[index - 1])) } };
});
const result = buildQuarterlyCompanySeries({ prefix: "nec-expense-", periods, displayPeriods: periods.slice(4),
  labels: { costOfSales: "売上原価", sga: "販売費及び一般管理費" }, chart: fy2024To2026Q2Chart,
  note: "連結損益計算書の累計額から単独四半期を算出。売上原価は売上収益から売上総利益を控除しています。費用は正の値で表示します。",
  sources: [...new Map(revenue.map(({ source }) => [source.url, source])).values()],
  labelFor: ({ fiscalYear, quarter }) => `${fiscalYear}年度 Q${quarter}` });
export const necExpenseQuarterlySeries = result.series;
export const necExpenseQuarterlyMovingAverageSeries = result.movingAverageSeries;
