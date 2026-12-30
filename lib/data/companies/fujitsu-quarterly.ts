import { cumulativeRecordSchema, type CumulativeRecord, type QuarterlyMetricKey } from "@/lib/data/quarterly";
import { buildStandardQuarterly } from "./standard-quarterly";
import { buildStandardCashFlow } from "./standard-cash-flow";

const restated = "https://global.fujitsu/-/media/Project/Fujitsu/Fujitsu-HQ/ir/documents/Financial_Results/2024/FY/2024FY-Financial-Summary-ja.pdf";
const annual2024 = "https://global.fujitsu/-/media/Project/Fujitsu/Fujitsu-HQ/ir/documents/Financial_Results/2024/FY/2024FY-Financial-Results-ja.pdf";
const q1_2025 = "https://global.fujitsu/-/media/Project/Fujitsu/Fujitsu-HQ/ir/documents/Financial_Results/2025Q1_Financial_Results_ja.pdf";
const q2_2025 = "https://global.fujitsu/-/media/Project/Fujitsu/Fujitsu-HQ/ir/documents/Financial_Results/2025Q2-Financial-Results-ja.pdf";
const q3_2025 = "https://global.fujitsu/-/media/Project/Fujitsu/Fujitsu-HQ/ir/documents/Financial_Results/FY2025/Q3/2025Q3-Financial-Results-ja.pdf";
const annual2025 = "https://global.fujitsu/-/media/Project/Fujitsu/Fujitsu-HQ/ir/documents/Financial_Results/FY2025/FY/2025FY-Financial-Results-ja.pdf";
const q1_2026 = "https://resources.global.fujitsu/prir/2026/07/2026Q1-Financial-Results-ja.pdf";
const q2_2026 = "https://resources.global.fujitsu/prir/2026/10/2026Q2-Financial-Results-ja.pdf";

// 2023年度Q1〜Q3は非継続事業を除外した決算説明資料の億円単位の単独値を累計化。
// Q4は組替後の通期短信の百万円単位の累計額。丸めの差はQ4に含まれる。
const rows: readonly [string, string, number, number, number][] = [
  ["fy2023-q1", restated, 734200, -4100, 4200],
  ["fy2023-q2", restated, 1572800, 34600, 37300],
  ["fy2023-q3", restated, 2435100, 33900, 25300],
  ["fy2023-q4", annual2024, 3476985, 149326, 254478],
  ["fy2024-q1", q1_2025, 759286, 14331, 16876],
  ["fy2024-q2", q2_2025, 1552182, 43000, 35636],
  ["fy2024-q3", q3_2025, 2408006, 105839, 88052],
  ["fy2024-q4", annual2024, 3550116, 265089, 219807],
  ["fy2025-q1", q1_2025, 749859, 33486, 171761],
  ["fy2025-q2", q2_2025, 1566542, 105345, 262002],
  ["fy2025-q3", q3_2025, 2451184, 211001, 343693],
  ["fy2025-q4", annual2025, 3502971, 348329, 449408],
  ["fy2026-q1", q1_2026, 779377, 52534, 40134],
  ["fy2026-q2", q2_2026, 1626358, 107602, 82581],
];
const keys: readonly QuarterlyMetricKey[] = ["operatingRevenue", "operatingIncome", "netIncomeAttributableToOwners"];

export const fujitsuCumulativeRecords: readonly CumulativeRecord[] = rows.flatMap(([periodId, url, revenue, income, profit]) => {
  const values = [revenue, income, profit];
  return keys.map((metricKey, index) => cumulativeRecordSchema.parse({
    periodId, metricKey, cumulativeValue: values[index], unit: "百万円",
    source: { label: `富士通 ${periodId} ${url === restated ? "組替後の決算説明資料（54ページ）" : "連結決算短信"}`, url, retrievedAt: "2026-12-30", docType: url === restated ? "決算説明資料" : "決算短信" },
  }));
});

const built = buildStandardQuarterly(fujitsuCumulativeRecords, rows.map(([periodId]) => periodId));
export const fujitsuQuarterlySeries = built.series;
export const fujitsuQuarterlyMovingAverageSeries = built.movingAverage;
export const fujitsuComparisonMovingAverageSeries = built.comparisonMovingAverage;

// CF計算書は継続・非継続事業を含む連結値。URLはCFの値を実際に確認した資料。
const cashRows: readonly [string, number, number, number][] = [
  ["https://global.fujitsu/-/media/Project/Fujitsu/Fujitsu-HQ/ir/documents/Financial_Results/2024/Q1/2024Q1-Financial-Results-ja.pdf", 168264, -42580, 32721],
  ["https://global.fujitsu/-/media/Project/Fujitsu/Fujitsu-HQ/ir/documents/Financial_Results/2024/Q2/2024Q2-Financial-Results-ja.pdf", 136461, -101846, 94023],
  ["https://global.fujitsu/-/media/Project/Fujitsu/Fujitsu-HQ/ir/documents/Financial_Results/2024/Q3/2024Q3-Financial-Results-ja.pdf", 152991, -83460, 142599],
  [annual2024, 309221, -157239, 195839],
  [q1_2025, 173746, -43258, 33821], [q2_2025, 136080, -87869, 81744],
  [q3_2025, 99185, -122307, 122455], [annual2025, 303882, -89176, 160898],
  [q1_2026, 226821, 174968, 30972], [q2_2026, 167647, 259064, 60461],
  [q3_2025, 191048, 199309, 85553], [annual2025, 338130, 144491, 108977],
  [q1_2026, 226654, -12184, 29874], [q2_2026, 129147, -41999, 78036],
];
const cash = buildStandardCashFlow(rows.map(([periodId], i) => ({
  periodId, source: { label: `富士通 ${periodId} 連結決算短信`, url: cashRows[i][0], retrievedAt: "2026-12-30", docType: "決算短信" as const },
  operatingCashFlow: cashRows[i][1], investingCashFlow: cashRows[i][2], capitalExpenditures: cashRows[i][3],
})));
export const fujitsuFcfSeries = cash.series;
export const fujitsuFcfMovingAverage = cash.movingAverage;
export const fujitsuComparisonFcfMovingAverage = cash.comparisonMovingAverage;
