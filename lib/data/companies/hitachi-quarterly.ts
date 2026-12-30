import { cumulativeRecordSchema, type CumulativeRecord, type QuarterlyMetricKey } from "@/lib/data/quarterly";
import { buildStandardQuarterly } from "./standard-quarterly";
import { buildStandardCashFlow } from "./standard-cash-flow";

const source = (date: string, file: string) => `https://www.hitachi.com/content/dam/hitachi/global/ja_jp/press/articles/${date}/${file}.pdf`;
const q1_2024 = source("2024/07/0731", "2024_1Q");
const q2_2024 = source("2024/10/1030", "2024_2Q");
const q3_2024 = source("2025/01/0131", "2024_3Q");
const annual2024 = source("2025/04/0428", "2024_An");
const q1_2025 = source("2025/07/0731", "2025_1Q");
const q2_2025 = source("2025/10/1030", "2025_2Q");
const q3_2025 = source("2026/01/0129", "2025_3Q");
const annual2025 = "https://www.hitachi.com/content/dam/hitachi/global/ja_jp/press/files/2026/04/0427/2025_An.pdf";
const q1_2026 = "https://www.hitachi.com/content/dam/hitachi/global/ja_jp/press/files/2026/07/0729/2026_1Q.pdf";
const q2_2026 = "https://www.hitachi.com/content/dam/hitachi/global/ja_jp/press/files/2026/10/1028/2026_2Q.pdf";

// 売上収益と親会社株主に帰属する利益。調整後営業利益は共通の営業利益とは別に扱う。
const rows: readonly [string, string, number, number][] = [
  ["fy2023-q1", q1_2024, 2322488, 70021],
  ["fy2023-q2", q2_2024, 4960069, 209103],
  ["fy2023-q3", q3_2024, 7218154, 445092],
  ["fy2023-q4", annual2024, 9728716, 589896],
  ["fy2024-q1", q1_2024, 2211423, 175325],
  ["fy2024-q2", q2_2024, 4545982, 292273],
  ["fy2024-q3", q3_2024, 7011222, 430785],
  ["fy2024-q4", annual2024, 9783370, 615724],
  ["fy2025-q1", q1_2025, 2258325, 192204],
  ["fy2025-q2", q2_2025, 4787406, 472862],
  ["fy2025-q3", q3_2025, 7501797, 638560],
  ["fy2025-q4", annual2025, 10586781, 802368],
  ["fy2026-q1", q1_2026, 2709586, 189450],
  ["fy2026-q2", q2_2026, 5614028, 416621],
];
const keys: readonly QuarterlyMetricKey[] = ["operatingRevenue", "netIncomeAttributableToOwners"];

export const hitachiCumulativeRecords: readonly CumulativeRecord[] = rows.flatMap(([periodId, url, revenue, profit]) => {
  const values = [revenue, profit];
  return keys.map((metricKey, index) => cumulativeRecordSchema.parse({
    periodId, metricKey, cumulativeValue: values[index], unit: "百万円",
    source: { label: `日立 ${periodId} 連結決算短信`, url, retrievedAt: "2026-12-30", docType: "決算短信" },
  }));
});

const built = buildStandardQuarterly(hitachiCumulativeRecords, rows.map(([periodId]) => periodId), keys);
export const hitachiQuarterlySeries = built.series;
export const hitachiQuarterlyMovingAverageSeries = built.movingAverage;
export const hitachiComparisonMovingAverageSeries = built.comparisonMovingAverage;

const cashRows: readonly [number, number, number][] = [
  [118161, -39863, 53785 + 35306], [316926, -110290, 116587 + 79165],
  [542865, -172003, 160881 + 113403], [956612, -131543, 232874 + 152271],
  [143120, -234395, 40931 + 31261], [323335, -311886, 90922 + 63810],
  [618161, -421587, 142575 + 101292], [1172240, -573650, 246847 + 144801],
  [442091, -74392, 60564 + 30123], [749627, 13397, 130833 + 67250],
  [1161898, -174391, 217553 + 103615], [1668061, -341553, 351790 + 146039],
  [496174, -29065, 94763 + 36398], [798878, -121541, 191391 + 75950],
];
const cash = buildStandardCashFlow(rows.map(([periodId, url], i) => ({
  periodId, source: { label: `日立 ${periodId} 連結決算短信`, url, retrievedAt: "2026-12-30", docType: "決算短信" as const },
  operatingCashFlow: cashRows[i][0], investingCashFlow: cashRows[i][1], capitalExpenditures: cashRows[i][2],
})));
export const hitachiFcfSeries = cash.series;
export const hitachiFcfMovingAverage = cash.movingAverage;
export const hitachiComparisonFcfMovingAverage = cash.comparisonMovingAverage;
