import { buildQuarterlyCompanySeries } from "@/lib/data/build-quarterly-company-series";
import { fy2024To2026Q2Chart } from "@/lib/data/quarterly";
import type { SourceRef } from "@/lib/data/schema";
import { necCumulativeRecords } from "./nec-quarterly";
import { fujitsuQuarterlySeries } from "./fujitsu-quarterly";

const hitachiSources: readonly SourceRef[] = [
  { label: "日立 2024年度決算補足資料（P2）", url: "https://www.hitachi.co.jp/New/cnews/month/2025/04/0428/2024_Ansup.xlsx", retrievedAt: "2026-12-30", docType: "その他" },
  { label: "日立 2025年度決算補足資料（P2）", url: "https://www.hitachi.com/content/dam/hitachi/global/ja_jp/press/files/2026/04/0427/2025_Ansup.xlsx", retrievedAt: "2026-12-30", docType: "その他" },
  { label: "日立 2026年度第2四半期決算補足資料（P2）", url: "https://www.hitachi.com/content/dam/hitachi/global/ja_jp/press/files/2026/10/1028/2026_2Qsup.xlsx", retrievedAt: "2026-12-30", docType: "その他" },
];
// 公式補足資料の四半期単独値。十億円から百万円に換算。
const hitachiEbitdaValues = [243500, 343900, 430900, 292200, 363300, 299900, 331500, 414400, 378800, 519600, 463500, 370200, 412800, 452300];
const hitachiEbitValues = [121800, 217900, 327100, 190900, 258100, 190100, 219300, 309900, 273700, 408100, 345600, 246500, 294100, 333300];
const periods = hitachiEbitdaValues.map((value, index) => ({
  periodId: `fy${2023 + Math.floor(index / 4)}-q${index % 4 + 1}`,
  fiscalYear: 2023 + Math.floor(index / 4), quarter: (index % 4 + 1) as 1 | 2 | 3 | 4,
  values: { ebitda: value },
}));
export const hitachiEbitda = buildQuarterlyCompanySeries({
  prefix: "", periods, displayPeriods: periods.slice(4), labels: { ebitda: "EBITDA" }, chart: fy2024To2026Q2Chart,
  note: "会社公表EBITDAは受取利息・支払利息調整後税引前利益（EBIT）に減価償却費・無形資産償却費を加えた指標です。十億円単位の公表値を百万円に換算しています。", sources: hitachiSources,
  labelFor: ({ fiscalYear, quarter }) => `${fiscalYear}年度Q${quarter}`,
});
export const hitachiEbitdaHistory = {
  ebitda: hitachiEbitdaValues,
  depreciation: hitachiEbitdaValues.map((value, index) => value - hitachiEbitValues[index]),
  sources: hitachiSources,
};

// NECのEBITDA＝売上総利益−販管費＋減価償却費・償却費。各期短信の連結累計値。
const necGrossLessSga = [187355-195412, 423873-395925, 670853-597502, 1005858-814013, 190170-184086, 423424-377475, 701883-566613, 1060556-777424, 216188-183681, 489251-375522, 761890-574921, 1181296-805555, 268363-208359, 588741-424224];
const necDepreciationCumulative = [46055, 93174, 141381, 187700, 40231, 79587, 119196, 158437, 37383, 77176, 117710, 154502, 39345, 76052];
const singleQuarter = (values: readonly number[]) => values.map((value, index) => value - (index % 4 ? values[index - 1] : 0));
const necDepreciation = singleQuarter(necDepreciationCumulative);
const necEbitdaValues = singleQuarter(necGrossLessSga.map((value, i) => value + necDepreciationCumulative[i]));
const necSources = [...new Map(necCumulativeRecords.map(({ source }) => [source.url, source])).values()];
const necPeriods = necEbitdaValues.map((value, index) => ({
  periodId: `fy${2023 + Math.floor(index / 4)}-q${index % 4 + 1}`,
  fiscalYear: 2023 + Math.floor(index / 4), quarter: (index % 4 + 1) as 1 | 2 | 3 | 4,
  values: { ebitda: value },
}));
export const necEbitda = buildQuarterlyCompanySeries({
  prefix: "", periods: necPeriods, displayPeriods: necPeriods.slice(4), labels: { ebitda: "EBITDA（算出値）" }, chart: fy2024To2026Q2Chart,
  note: "売上総利益から販売費及び一般管理費を引き、連結CF計算書の減価償却費及び償却費を足した参考値。その他の損益は含みません。四半期単独値は累計値の差です。", sources: necSources,
  labelFor: ({ fiscalYear, quarter }) => `${fiscalYear}年度Q${quarter}`,
});
export const necEbitdaHistory = { ebitda: necEbitdaValues, depreciation: necDepreciation, sources: necSources };

const fujitsuDepreciation = [32100, 29300, 30700, 33800, 30200, 30800, 32200, 36400, 32400, 33800];
const fujitsuSources: readonly SourceRef[] = [
  { label: "富士通 2025年度第1四半期決算概要（39ページ）", url: "https://global.fujitsu/-/media/Project/Fujitsu/Fujitsu-HQ/ir/documents/Presentation/2025Q1_Financial_Summary_ja.pdf", retrievedAt: "2026-12-30", docType: "決算説明資料" },
  { label: "富士通 2025年度第2四半期決算概要（41ページ）", url: "https://global.fujitsu/-/media/Project/Fujitsu/Fujitsu-HQ/ir/documents/Presentation/2025Q2-Financial-Summary-ja.pdf", retrievedAt: "2026-12-30", docType: "決算説明資料" },
  { label: "富士通 2025年度第3四半期決算概要（45ページ）", url: "https://global.fujitsu/-/media/Project/Fujitsu/Fujitsu-HQ/ir/documents/Financial_Results/FY2025/Q3/2025Q3-Financial-Summary-ja.pdf", retrievedAt: "2026-12-30", docType: "決算説明資料" },
  { label: "富士通 2025年度決算概要（70ページ）", url: "https://global.fujitsu/-/media/Project/Fujitsu/Fujitsu-HQ/ir/documents/Financial_Results/FY2025/FY/2025FY-Financial-Summary-ja.pdf", retrievedAt: "2026-12-30", docType: "決算説明資料" },
  { label: "富士通 2026年度第1四半期決算概要（36ページ）", url: "https://resources.global.fujitsu/prir/2026/07/2026Q1-Financial-Summary-ja.pdf", retrievedAt: "2026-12-30", docType: "決算説明資料" },
  { label: "富士通 2026年度第2四半期決算概要（42ページ）", url: "https://resources.global.fujitsu/prir/2026/10/2026Q2-Financial-Summary-ja.pdf", retrievedAt: "2026-12-30", docType: "決算説明資料" },
];
const fujitsuIncome = fujitsuQuarterlySeries.find((series) => series.key === "operatingIncome")!;
const fujitsuEbitdaPoints = fujitsuIncome.points.map((point, index) => ({ ...point, value: point.value + fujitsuDepreciation[index] }));
const fujitsuAverage = fujitsuEbitdaPoints.map((point, index) => ({ ...point,
  value: index < 3 ? null : fujitsuEbitdaPoints.slice(index - 3, index + 1).reduce((sum, item) => sum + item.value, 0) / 4,
}));
export const fujitsuEbitda = {
  series: [{ key: "ebitda", label: "EBITDA（算出値）", unit: "百万円" as const, points: fujitsuEbitdaPoints, chart: fy2024To2026Q2Chart, latestNote: fy2024To2026Q2Chart.latestNote,
    note: "継続事業の営業利益に有形固定資産・無形資産・リース資産の減価償却費及び償却費を加えた参考値です。償却費は会社公表の億円単位の累計値を差分化しています。2023年度の組替後の四半期償却費は確認できないため、2024年度Q1〜Q3の4期MAは欠測です。", sources: [...fujitsuIncome.sources, ...fujitsuSources] }],
  movingAverageSeries: [{ key: "ebitda", label: "EBITDA（算出値）", unit: "百万円" as const, points: fujitsuAverage }],
};
export const fujitsuEbitdaHistory = { ebitda: fujitsuEbitdaPoints.map((point) => point.value), depreciation: fujitsuDepreciation, sources: [...fujitsuIncome.sources, ...fujitsuSources] };
