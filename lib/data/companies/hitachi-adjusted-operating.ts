import { buildQuarterlyCompanySeries } from "@/lib/data/build-quarterly-company-series";
import { fy2024To2026Q2Chart } from "@/lib/data/quarterly";
import { hitachiEbitdaHistory } from "./new-company-ebitda";

// 日立の決算補足資料（P2「Adjusted operating income」）に掲載された四半期単独額。十億円を百万円へ換算。
const values = [130500, 194900, 200200, 230100, 197600, 207100, 250100, 316600, 211000, 297000, 317600, 373500, 294200, 348900];
const periods = values.map((value, index) => ({ periodId: `fy${2023 + Math.floor(index / 4)}-q${index % 4 + 1}`,
  fiscalYear: 2023 + Math.floor(index / 4), quarter: (index % 4 + 1) as 1 | 2 | 3 | 4,
  values: { adjustedOperatingIncome: value } }));
const options = {
  prefix: "",
  periods,
  labels: { adjustedOperatingIncome: "調整後営業利益" },
  chart: fy2024To2026Q2Chart,
  note: "会社公表の調整後営業利益は売上収益から売上原価と販売費及び一般管理費を控除した指標で、共通の営業利益には使用しません。十億円単位の公表値を百万円に換算しています。",
  sources: hitachiEbitdaHistory.sources,
  labelFor: ({ fiscalYear, quarter }: (typeof periods)[number]) => `${fiscalYear}年度 Q${quarter}`,
};
export const hitachiAdjustedOperating = buildQuarterlyCompanySeries({ ...options, displayPeriods: periods.slice(4) });
// 比較用は暦年2024年1〜3月（fy2023-q4）を基準期にするため、1期前からMAを用意する。
export const hitachiAdjustedOperatingComparison = buildQuarterlyCompanySeries({ ...options, displayPeriods: periods.slice(3) });
