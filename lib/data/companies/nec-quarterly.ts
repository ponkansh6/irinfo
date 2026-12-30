import { buildFcfMovingAverageSeries, buildFcfSeries, cumulativeRecordSchema, fy2024To2026Q2Chart, quarterPeriodIds, type CumulativeRecord, type QuarterlyMetricKey } from "@/lib/data/quarterly";
import { buildStandardQuarterly } from "./standard-quarterly";

// 連結決算短信の各年度累計額。2026年度は第2四半期まで。
const rows: readonly [string, string, number, number, number][] = [
  ["fy2023-q1", "https://jpn.nec.com/press/202307/images/2801-01-01.pdf", 706542, -8125, -7388],
  ["fy2023-q2", "https://jpn.nec.com/press/202310/images/3001-01-01.pdf", 1548801, 27995, 12914],
  ["fy2023-q3", "https://jpn.nec.com/press/202401/images/3001-01-01.pdf", 2393276, 69815, 34040],
  ["fy2023-q4", "https://jpn.nec.com/press/202404/images/2601-01-01.pdf", 3477262, 188012, 149521],
  ["fy2024-q1", "https://jpn.nec.com/press/202407/images/3001-01-01.pdf", 690296, 4540, -5836],
  ["fy2024-q2", "https://jpn.nec.com/press/202410/images/2901-01-01.pdf", 1486676, 44693, 13460],
  ["fy2024-q3", "https://group.nec/assets/global/ja/about/ir/library/pdf/202501/images/3001-01-01.pdf", 2321809, 126166, 71554],
  ["fy2024-q4", "https://group.nec/assets/global/ja/about/ir/library/pdf/202504/images/2801-01-01.pdf", 3423431, 256497, 175183],
  ["fy2025-q1", "https://group.nec/assets/global/ja/about/ir/library/pdf/202507/images/2901-01-01.pdf", 715658, 35389, 19310],
  ["fy2025-q2", "https://group.nec/assets/global/ja/about/ir/library/pdf/202510/images/2901-01-01.pdf", 1569779, 118570, 72830],
  ["fy2025-q3", "https://group.nec/assets/global/ja/about/ir/library/pdf/202601/images/2901-01-01.pdf", 2422317, 185161, 142278],
  ["fy2025-q4", "https://group.nec/assets/global/ja/about/ir/library/pdf/260428/2804-01-01.pdf", 3582733, 359913, 270228],
  ["fy2026-q1", "https://group.nec/assets/global/ja/about/ir/library/pdf/202607/2907-01-01.pdf", 819774, 58770, 49698],
  ["fy2026-q2", "https://group.nec/assets/global/ja/about/ir/library/pdf/202610/2810-01-01.pdf", 1753857, 146154, 116439],
];

const keys: readonly QuarterlyMetricKey[] = ["operatingRevenue", "operatingIncome", "netIncomeAttributableToOwners"];

export const necCumulativeRecords: readonly CumulativeRecord[] = rows.flatMap(([periodId, url, revenue, income, profit]) => {
  const values = [revenue, income, profit];
  return keys.map((metricKey, index) => cumulativeRecordSchema.parse({
    periodId, metricKey, cumulativeValue: values[index], unit: "百万円",
    source: { label: `NEC ${periodId} 連結決算短信`, url, retrievedAt: "2026-12-30", docType: "決算短信" },
  }));
});

const built = buildStandardQuarterly(necCumulativeRecords, rows.map(([periodId]) => periodId));
export const necQuarterlySeries = built.series;
export const necQuarterlyMovingAverageSeries = built.movingAverage;
export const necComparisonMovingAverageSeries = built.comparisonMovingAverage;

// 営業CF、投資CF、取得支出（有形＋無形）の累計。単位は百万円。
const cashRows: readonly [number, number, number][] = [
  [86385, -13085, 15284 + 4728], [26826, -35017, 36954 + 11169],
  [27784, -46813, 51478 + 16070], [271228, -76015, 75176 + 24591],
  [103741, -21726, 18228 + 5304], [58705, -52929, 42335 + 11204],
  [51796, -53388, 49816 + 17847], [344408, -131164, 126410 + 24215],
  [253065, 100, 4358 + 5489], [177400, -3246, 13762 + 10158],
  [166208, 35638, 54960 + 15420], [438463, 33686, 70325 + 21231],
  [160178, -401358, 13459 + 4728], [18600, -431193, 43652 + 10927],
];
const cashFlowValues = Object.fromEntries(rows.map(([periodId], i) => [periodId, {
  operatingCashFlow: cashRows[i][0], investingCashFlow: cashRows[i][1], capitalExpenditures: cashRows[i][2],
}]));
const cashSources = Object.fromEntries(rows.map(([periodId], i) => [periodId, {
  label: `NEC ${periodId} 連結決算短信`, url: rows[i][1], retrievedAt: "2026-12-30", docType: "決算短信" as const,
}]));
function fcf(periodIds: readonly string[]) {
  return buildFcfSeries({ periodIds, cashFlowValues, sources: cashSources,
    labelFor: (id) => id.replace(/^fy(\d+)-q([1-4])$/, "$1年度Q$2"),
    note: "営業活動によるCFから有形固定資産及び無形資産の取得支出を差し引いた値。", chart: fy2024To2026Q2Chart, latestNote: fy2024To2026Q2Chart.latestNote });
}
const historyFcf = fcf(rows.map(([periodId]) => periodId));
export const necFcfSeries = fcf(quarterPeriodIds);
export const necFcfMovingAverage = buildFcfMovingAverageSeries(historyFcf.points, necFcfSeries.points);
export const necComparisonFcfMovingAverage = buildFcfMovingAverageSeries(historyFcf.points, historyFcf.points);
