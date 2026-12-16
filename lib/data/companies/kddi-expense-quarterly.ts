import { buildQuarterlyCompanySeries } from "@/lib/data/build-quarterly-company-series";
import type { SourceRef } from "@/lib/data/schema";

type ExpenseKey = "costOfSales" | "sga";
type PeriodId = `fy${number}-q${1 | 2 | 3 | 4}`;

type ExpenseQuarter = {
  periodId: PeriodId;
  fiscalYear: number;
  quarter: 1 | 2 | 3 | 4;
  values: Readonly<Record<ExpenseKey, number>>;
};

const RETRIEVED_AT = "2026-12-16";
const BASE_URL =
  "https://www.kddi.com/content/dam/kddi-com/extlib/files/corporate/ir/library/presentation/";

function source(
  label: string,
  path: string,
  docType: SourceRef["docType"] = "決算短信",
): SourceRef {
  return { label, url: `${BASE_URL}${path}`, retrievedAt: RETRIEVED_AT, docType };
}

// 短信URLは kddi-quarterly.ts の出典を再利用する。
// 2026年3月31日にビッグローブ等の架空循環取引に伴う過年度訂正が公表されたため、
// 訂正対象期は訂正版短信・訂正報告書およびその比較情報（訂正後の比較情報）を採用した。
// 下記の累計値は訂正後値である。
const sourceRefs: readonly SourceRef[] = [
  source("2025年3月期 第1四半期決算短信〔IFRS〕（連結）（訂正版・前年同期比較情報）", "2025/pdf/kddi_2025_1qc_r_yD80Ww.pdf"),
  {
    label: "第41期半期報告書の訂正報告書（前中間連結会計期間）",
    url: "https://www.kddi.com/extlib/files/corporate/ir/library/yuka_shoken/pdf/yuho_2025_i_r_rW4LVy.pdf",
    retrievedAt: RETRIEVED_AT,
    docType: "その他",
  },
  source("2025年3月期 第3四半期決算短信〔IFRS〕（連結）（訂正版・前年同期比較情報）", "2025/pdf/kddi_2025_3qc_r_mXws2C.pdf"),
  source("2025年3月期 決算短信〔IFRS〕（連結）（訂正版・前年同期比較情報）", "2025/pdf/kddi_2025_4qc_r_RILYRq.pdf"),
  source("2025年3月期 第1四半期決算短信〔IFRS〕（連結）（訂正版）", "2025/pdf/kddi_2025_1qc_r_yD80Ww.pdf"),
  source("2026年3月期 第2四半期決算短信〔IFRS〕（連結）（訂正版・前年同期比較情報）", "2026/pdf/kddi_2026_2qc_r_ZKqaIm.pdf"),
  source("2025年3月期 第3四半期決算短信〔IFRS〕（連結）（訂正版）", "2025/pdf/kddi_2025_3qc_r_mXws2C.pdf"),
  source("2025年3月期 決算短信〔IFRS〕（連結）（訂正版）", "2025/pdf/kddi_2025_4qc_r_RILYRq.pdf"),
  source("2026年3月期 第1四半期決算短信〔IFRS〕（連結）（訂正版）", "2026/pdf/kddi_2026_1qc_r_nM1vNE.pdf"),
  source("2026年3月期 第2四半期決算短信〔IFRS〕（連結）（訂正版）", "2026/pdf/kddi_2026_2qc_r_ZKqaIm.pdf"),
  source("2026年3月期 第3四半期決算短信〔IFRS〕（連結）", "2026/pdf/kddi_2026_3qc_tswo7u.pdf"),
  source("2026年3月期 決算短信〔IFRS〕（連結）", "2026/pdf/kddi_2026_4qc_PsXBu3.pdf"),
  source("2027年3月期 第1四半期決算短信〔IFRS〕（連結）", "2027/pdf/kddi_2027_1qc_fRT19b.pdf"),
  source("2027年3月期 第2四半期（中間期）決算短信〔IFRS〕（連結）", "2027/pdf/kddi_2027_2qc_QMvjv1.pdf"),
];

// 累計値（訂正後値、百万円）。単独値は Q1=累計、Q2以降は直前累計との差分とし、負値化する。
const cumulativeByYear = [
  { fiscalYear: 2023, costOfSales: [721_264, 1_520_628, 2_372_476, 3_274_423], sga: [340_813, 685_079, 1_029_865, 1_543_774] },
  { fiscalYear: 2024, costOfSales: [752_568, 1_563_631, 2_419_551, 3_343_655], sga: [352_643, 707_136, 1_063_283, 1_429_465] },
  { fiscalYear: 2025, costOfSales: [800_256, 1_648_970, 2_529_538, 3_481_279], sga: [362_623, 732_759, 1_108_261, 1_529_370] },
  { fiscalYear: 2026, costOfSales: [835_234, 1_720_817], sga: [355_552, 800_074] },
];

// Retain FY23 Q1 as well for the January–March 2024 comparison window.
const periods: readonly ExpenseQuarter[] = cumulativeByYear.flatMap(({ fiscalYear, costOfSales, sga }) =>
  costOfSales.map((cumulativeCost, index) => {
    const quarter = (index + 1) as 1 | 2 | 3 | 4;
    return {
      periodId: `fy${fiscalYear}-q${quarter}` as PeriodId,
      fiscalYear,
      quarter,
      values: {
        costOfSales: -(cumulativeCost - (index === 0 ? 0 : costOfSales[index - 1])),
        sga: -(sga[index] - (index === 0 ? 0 : sga[index - 1])),
      },
    };
  }),
);

export const kddiExpenseHistory = {
  costOfSales: new Map(periods.map(p => [p.periodId, p.values.costOfSales])),
  sga: new Map(periods.map(p => [p.periodId, p.values.sga])),
};

const displayPeriods = periods.filter(({ fiscalYear }) => fiscalYear >= 2024);

const labels: Readonly<Record<ExpenseKey, string>> = {
  costOfSales: "売上原価",
  sga: "販売費及び一般管理費",
};

const chart = {
  yearGroups: [
    { label: "2025", suffix: "年3月期", startIndex: 0, endIndex: 4 },
    { label: "2026", suffix: "年3月期", startIndex: 4, endIndex: 8 },
    { label: "2027", suffix: "年3月期", startIndex: 8, endIndex: 10 },
  ],
  rangeLabel: "2025年3月期Q1〜2027年3月期Q2",
  latestNote: "2027年3月期はQ2まで公表済み",
} as const;

const kddiExpenseSeries = buildQuarterlyCompanySeries({
  prefix: "kddi-expense-",
  periods,
  displayPeriods,
  labels,
  chart,
  note: "Q1は累計値、Q2以降は当該累計値から直前四半期までの累計値を差し引いて算出。費用は負値で表示します。",
  sources: sourceRefs,
  labelFor: ({ fiscalYear, quarter }) => `${fiscalYear + 1}年3月期 Q${quarter}`,
});

export const kddiExpenseQuarterlySeries = kddiExpenseSeries.series;
export const kddiExpenseQuarterlyMovingAverageSeries = kddiExpenseSeries.movingAverageSeries;
