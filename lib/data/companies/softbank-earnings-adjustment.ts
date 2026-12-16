import type {
  QuarterlyChartMovingAverageSeries,
  QuarterlyChartSeries,
  QuarterlyEarningsAdjustmentRecord,
  QuarterlyMovingAveragePoint,
} from "@/lib/data/quarterly";
import type { SourceRef } from "@/lib/data/schema";
import { buildEarningsAdjustmentQuarterlyData } from "./earnings-adjustment-quarterly";

const allPeriodIds = [
  "fy2023-q1", "fy2023-q2", "fy2023-q3", "fy2023-q4",
  "fy2024-q1", "fy2024-q2", "fy2024-q3", "fy2024-q4",
  "fy2025-q1", "fy2025-q2", "fy2025-q3", "fy2025-q4",
  "fy2026-q1", "fy2026-q2",
] as const;
type PeriodId = (typeof allPeriodIds)[number];

const RETRIEVED_AT = "2026-12-16";
const BASE_URL =
  "https://www.softbank.jp/corp/set/data/ir/documents/financial_reports/";

function source(label: string, path: string): SourceRef {
  return { label, url: `${BASE_URL}${path}`, retrievedAt: RETRIEVED_AT, docType: "決算短信" };
}

// 短信URLは softbank-quarterly.ts の出典を再利用する。
const SOURCES: Record<PeriodId, SourceRef> = {
  "fy2023-q1": source("2024年3月期 第1四半期決算短信〔IFRS〕（連結）", "fy2023/pdf/sbkk_financial_report_20230804.pdf"),
  "fy2023-q2": source("2024年3月期 第2四半期（中間期）決算短信〔IFRS〕（連結）", "fy2023/pdf/sbkk_financial_report_20231108.pdf"),
  "fy2023-q3": source("2024年3月期 第3四半期決算短信〔IFRS〕（連結）", "fy2023/pdf/sbkk_financial_report_20240207.pdf"),
  "fy2023-q4": source("2024年3月期 決算短信〔IFRS〕（連結）", "fy2023/pdf/sbkk_financial_report_20240509.pdf"),
  "fy2024-q1": source("2025年3月期 第1四半期決算短信〔IFRS〕（連結）", "fy2024/pdf/sbkk_financial_report_20240806.pdf"),
  "fy2024-q2": source("2025年3月期 第2四半期（中間期）決算短信〔IFRS〕（連結）", "fy2024/pdf/sbkk_financial_report_20241108.pdf"),
  "fy2024-q3": source("2025年3月期 第3四半期決算短信〔IFRS〕（連結）", "fy2024/pdf/sbkk_financial_report_20250210.pdf"),
  "fy2024-q4": source("2025年3月期 決算短信〔IFRS〕（連結）", "fy2024/pdf/sbkk_financial_report_20250508.pdf"),
  "fy2025-q1": source("2026年3月期 第1四半期決算短信〔IFRS〕（連結）", "fy2025/pdf/sbkk_financial_report_20250805.pdf"),
  "fy2025-q2": source("2026年3月期 第2四半期（中間期）決算短信〔IFRS〕（連結）", "fy2025/pdf/sbkk_financial_report_20251105.pdf"),
  "fy2025-q3": source("2026年3月期 第3四半期決算短信〔IFRS〕（連結）", "fy2025/pdf/sbkk_financial_report_20260209.pdf"),
  "fy2025-q4": source("2026年3月期 決算短信〔IFRS〕（連結）", "fy2025/pdf/sbkk_financial_report_20260511.pdf"),
  "fy2026-q1": source("2027年3月期 第1四半期決算短信〔IFRS〕（連結）", "fy2026/pdf/sbkk_financial_report_20260804.pdf"),
  "fy2026-q2": source("2027年3月期 第2四半期（中間期）決算短信〔IFRS〕（連結）", "fy2026/pdf/sbkk_financial_report_20261109.pdf"),
};

function labelFor(periodId: PeriodId): string {
  const match = periodId.match(/^fy(\d+)-q([1-4])$/);
  const fiscalYear = match ? Number(match[1]) : 2024;
  const quarter = match ? match[2] : "1";
  return `${fiscalYear + 1}年3月期 Q${quarter}`;
}

const chart = {
  yearGroups: [
    { label: "2025", suffix: "年3月期", startIndex: 0, endIndex: 4 },
    { label: "2026", suffix: "年3月期", startIndex: 4, endIndex: 8 },
    { label: "2027", suffix: "年3月期", startIndex: 8, endIndex: 10 },
  ],
  rangeLabel: "2025年3月期Q1〜2027年3月期Q2",
  latestNote: "2027年3月期はQ2まで公表済み",
} as const;

// 累計値（百万円）。金融純額は金融収益−金融費用、税は負値で保持する。
const cumulativeByYear = [
  { fiscalYear: 2023, financeNet: [-9_872, -26_859, -49_505, -48_494], incomeTax: [-75_037, -128_161, -187_790, -215_647] },
  { fiscalYear: 2024, financeNet: [-33_183, -63_521, -79_610, -105_676], incomeTax: [-73_343, -131_854, -199_074, -224_771] },
  { fiscalYear: 2025, financeNet: [-16_683, -39_432, -61_585, -95_106], incomeTax: [-88_134, -98_253, -170_815, -203_399] },
  { fiscalYear: 2026, financeNet: [-19_827, 20_279], incomeTax: [-79_674, -201_296] },
];

const records: readonly QuarterlyEarningsAdjustmentRecord<PeriodId>[] = cumulativeByYear.flatMap(
  ({ fiscalYear, financeNet, incomeTax }) =>
    financeNet.map((cumulativeFinanceNet, index) => {
      const quarter = (index + 1) as 1 | 2 | 3 | 4;
      const periodId = `fy${fiscalYear}-q${quarter}` as PeriodId;
      return {
        periodId,
        cumulativeFinanceNet,
        cumulativeIncomeTax: incomeTax[index],
        source: SOURCES[periodId],
      };
    }),
);

const displayPeriodIds: readonly PeriodId[] = [
  "fy2024-q1", "fy2024-q2", "fy2024-q3", "fy2024-q4",
  "fy2025-q1", "fy2025-q2", "fy2025-q3", "fy2025-q4",
  "fy2026-q1", "fy2026-q2",
];

export const softbankEarningsAdjustmentQuarterlyData = buildEarningsAdjustmentQuarterlyData({
  records,
  displayPeriodIds,
  labelFor,
  latestNote: "2027年3月期はQ2まで公表済み",
  chart,
});

// 調整後支払利息（推計）: 利息の支払額（現金支払額）の累計を単独化し、
// -(単独利息 - 年次リース金利/4) とする。2027年3月期は2026年3月期の年額を仮置きする。
const interestCumulativeByYear = [
  { fiscalYear: 2023, values: [14_097, 29_756, 43_770, 62_922] },
  { fiscalYear: 2024, values: [17_990, 40_331, 57_824, 78_451] },
  { fiscalYear: 2025, values: [19_705, 43_287, 64_646, 91_794] },
  { fiscalYear: 2026, values: [27_148, 59_373] },
];

const leaseInterestAnnualByFiscalYear: Readonly<Record<number, number>> = {
  2023: 9_659,
  2024: 22_761,
  2025: 20_935,
  2026: 20_935,
};

const adjustedInterestHistoryPoints = interestCumulativeByYear.flatMap(({ fiscalYear, values }) =>
  values.map((cumulative, index) => {
    const quarter = (index + 1) as 1 | 2 | 3 | 4;
    const periodId = `fy${fiscalYear}-q${quarter}` as PeriodId;
    const singleInterest = cumulative - (index === 0 ? 0 : values[index - 1]);
    const value = -(singleInterest - leaseInterestAnnualByFiscalYear[fiscalYear] / 4);
    return { periodId, fiscalYear, quarter, value };
  }),
).filter(({ fiscalYear, quarter }) => !(fiscalYear === 2023 && quarter === 1));

const adjustedInterestPoints = adjustedInterestHistoryPoints
  .filter(({ fiscalYear }) => fiscalYear >= 2024)
  .map(({ periodId, fiscalYear, quarter, value }) => ({
    periodId,
    label: labelFor(periodId),
    fiscalYear,
    quarter,
    value,
    unit: "百万円" as const,
  }));

const adjustedInterestMovingAverageHistoryPoints: readonly QuarterlyMovingAveragePoint<PeriodId>[] =
  adjustedInterestHistoryPoints.map(({ periodId, fiscalYear, quarter }, index) => {
    const window = adjustedInterestHistoryPoints.slice(index - 3, index + 1);
    const movingAverageValue = window.length === 4
      ? window.reduce((sum, point) => sum + point.value, 0) / 4
      : null;
    return {
      periodId,
      label: labelFor(periodId),
      fiscalYear,
      quarter,
      value: movingAverageValue,
      unit: "百万円" as const,
    };
  });

const adjustedInterestMovingAveragePoints = adjustedInterestMovingAverageHistoryPoints.filter(
  ({ fiscalYear }) => fiscalYear >= 2024,
);

export const softbankAdjustedInterestSources: readonly SourceRef[] = [
  ...Object.values(SOURCES),
  {
    label: "2025年3月期 有価証券報告書（リース負債に係る金利費用）",
    url: "https://www.softbank.jp/corp/set/data/ir/documents/security_reports/pdf/sbkk_fy2024_security_reports.pdf",
    retrievedAt: RETRIEVED_AT,
    docType: "その他",
  },
  {
    label: "2026年3月期 有価証券報告書（リース負債に係る金利費用）",
    url: "https://disclosure2dl.edinet-fsa.go.jp/searchdocument/pdf/S100YE76.pdf",
    retrievedAt: RETRIEVED_AT,
    docType: "その他",
  },
];

export const softbankAdjustedInterestSeries: readonly QuarterlyChartSeries<PeriodId>[] = [{
  key: "softbank-adjusted-interest-estimate",
  label: "調整後支払利息（推計）",
  unit: "百万円",
  points: adjustedInterestPoints,
  note: "連結CFの利息の支払額（現金支払額）から推定したリース負債金利を控除した推計値です。支払利息の内訳が開示されていないため現金支払額を基礎としており、金融費用の支払利息そのものではありません。四半期のリース金利は有価証券報告書の年額を4等分し、2027年3月期は2026年3月期の年額を仮置きしています。金融事業を含む連結CF項目に基づきます。",
  chart,
  latestNote: chart.latestNote,
  sources: softbankAdjustedInterestSources,
}];

export const softbankAdjustedInterestMovingAverageSeries: readonly QuarterlyChartMovingAverageSeries<PeriodId>[] = [{
  key: "softbank-adjusted-interest-estimate",
  label: "調整後支払利息（推計）",
  unit: "百万円",
  points: adjustedInterestMovingAveragePoints,
}];
