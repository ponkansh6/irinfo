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
  "https://www.softbank.jp/corp/set/data/ir/documents/financial_reports/";

function source(label: string, path: string): SourceRef {
  return { label, url: `${BASE_URL}${path}`, retrievedAt: RETRIEVED_AT, docType: "決算短信" };
}

// 短信URLは softbank-quarterly.ts の出典を再利用する。
const sourceRefs: readonly SourceRef[] = [
  source("2024年3月期 第1四半期決算短信〔IFRS〕（連結）", "fy2023/pdf/sbkk_financial_report_20230804.pdf"),
  source("2024年3月期 第2四半期（中間期）決算短信〔IFRS〕（連結）", "fy2023/pdf/sbkk_financial_report_20231108.pdf"),
  source("2024年3月期 第3四半期決算短信〔IFRS〕（連結）", "fy2023/pdf/sbkk_financial_report_20240207.pdf"),
  source("2024年3月期 決算短信〔IFRS〕（連結）", "fy2023/pdf/sbkk_financial_report_20240509.pdf"),
  source("2025年3月期 第1四半期決算短信〔IFRS〕（連結）", "fy2024/pdf/sbkk_financial_report_20240806.pdf"),
  source("2025年3月期 第2四半期（中間期）決算短信〔IFRS〕（連結）", "fy2024/pdf/sbkk_financial_report_20241108.pdf"),
  source("2025年3月期 第3四半期決算短信〔IFRS〕（連結）", "fy2024/pdf/sbkk_financial_report_20250210.pdf"),
  source("2025年3月期 決算短信〔IFRS〕（連結）", "fy2024/pdf/sbkk_financial_report_20250508.pdf"),
  source("2026年3月期 第1四半期決算短信〔IFRS〕（連結）", "fy2025/pdf/sbkk_financial_report_20250805.pdf"),
  source("2026年3月期 第2四半期（中間期）決算短信〔IFRS〕（連結）", "fy2025/pdf/sbkk_financial_report_20251105.pdf"),
  source("2026年3月期 第3四半期決算短信〔IFRS〕（連結）", "fy2025/pdf/sbkk_financial_report_20260209.pdf"),
  source("2026年3月期 決算短信〔IFRS〕（連結）", "fy2025/pdf/sbkk_financial_report_20260511.pdf"),
  source("2027年3月期 第1四半期決算短信〔IFRS〕（連結）", "fy2026/pdf/sbkk_financial_report_20260804.pdf"),
  source("2027年3月期 第2四半期（中間期）決算短信〔IFRS〕（連結）", "fy2026/pdf/sbkk_financial_report_20261109.pdf"),
];

// 累計値（百万円）。単独値は Q1=累計、Q2以降は直前累計との差分とし、負値化する。
const cumulativeByYear = [
  { fiscalYear: 2023, costOfSales: [713_739, 1_466_511, 2_292_632, 3_150_653], sga: [478_516, 970_792, 1_506_280, 2_081_765] },
  { fiscalYear: 2024, costOfSales: [762_330, 1_574_416, 2_440_200, 3_384_115], sga: [510_203, 1_032_097, 1_585_442, 2_200_591] },
  { fiscalYear: 2025, costOfSales: [837_929, 1_721_400, 2_647_873, 3_654_685], sga: [544_454, 1_109_420, 1_715_865, 2_384_078] },
  { fiscalYear: 2026, costOfSales: [926_009, 1_959_316], sga: [590_154, 1_201_134] },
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

export const softbankExpenseHistory = {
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

const softbankExpenseSeries = buildQuarterlyCompanySeries({
  prefix: "softbank-expense-",
  periods,
  displayPeriods,
  labels,
  chart,
  note: "Q1は累計値、Q2以降は当該累計値から直前四半期までの累計値を差し引いて算出。費用は負値で表示します。",
  sources: sourceRefs,
  labelFor: ({ fiscalYear, quarter }) => `${fiscalYear + 1}年3月期 Q${quarter}`,
});

export const softbankExpenseQuarterlySeries = softbankExpenseSeries.series;
export const softbankExpenseQuarterlyMovingAverageSeries = softbankExpenseSeries.movingAverageSeries;
