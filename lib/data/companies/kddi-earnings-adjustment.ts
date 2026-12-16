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
const SOURCES: Record<PeriodId, SourceRef> = {
  "fy2023-q1": source("2025年3月期 第1四半期決算短信〔IFRS〕（連結）（訂正版・前年同期比較情報）", "2025/pdf/kddi_2025_1qc_r_yD80Ww.pdf"),
  "fy2023-q2": {
    label: "第41期半期報告書の訂正報告書（前中間連結会計期間）",
    url: "https://www.kddi.com/extlib/files/corporate/ir/library/yuka_shoken/pdf/yuho_2025_i_r_rW4LVy.pdf",
    retrievedAt: RETRIEVED_AT,
    docType: "その他",
  },
  "fy2023-q3": source("2025年3月期 第3四半期決算短信〔IFRS〕（連結）（訂正版・前年同期比較情報）", "2025/pdf/kddi_2025_3qc_r_mXws2C.pdf"),
  "fy2023-q4": source("2025年3月期 決算短信〔IFRS〕（連結）（訂正版・前年同期比較情報）", "2025/pdf/kddi_2025_4qc_r_RILYRq.pdf"),
  "fy2024-q1": source("2025年3月期 第1四半期決算短信〔IFRS〕（連結）（訂正版）", "2025/pdf/kddi_2025_1qc_r_yD80Ww.pdf"),
  "fy2024-q2": source("2026年3月期 第2四半期決算短信〔IFRS〕（連結）（訂正版・前年同期比較情報）", "2026/pdf/kddi_2026_2qc_r_ZKqaIm.pdf"),
  "fy2024-q3": source("2025年3月期 第3四半期決算短信〔IFRS〕（連結）（訂正版）", "2025/pdf/kddi_2025_3qc_r_mXws2C.pdf"),
  "fy2024-q4": source("2025年3月期 決算短信〔IFRS〕（連結）（訂正版）", "2025/pdf/kddi_2025_4qc_r_RILYRq.pdf"),
  "fy2025-q1": source("2026年3月期 第1四半期決算短信〔IFRS〕（連結）（訂正版）", "2026/pdf/kddi_2026_1qc_r_nM1vNE.pdf"),
  "fy2025-q2": source("2026年3月期 第2四半期決算短信〔IFRS〕（連結）（訂正版）", "2026/pdf/kddi_2026_2qc_r_ZKqaIm.pdf"),
  "fy2025-q3": source("2026年3月期 第3四半期決算短信〔IFRS〕（連結）", "2026/pdf/kddi_2026_3qc_tswo7u.pdf"),
  "fy2025-q4": source("2026年3月期 決算短信〔IFRS〕（連結）", "2026/pdf/kddi_2026_4qc_PsXBu3.pdf"),
  "fy2026-q1": source("2027年3月期 第1四半期決算短信〔IFRS〕（連結）", "2027/pdf/kddi_2027_1qc_fRT19b.pdf"),
  "fy2026-q2": source("2027年3月期 第2四半期（中間期）決算短信〔IFRS〕（連結）", "2027/pdf/kddi_2027_2qc_QMvjv1.pdf"),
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

// 累計値（訂正後値、百万円）。金融純額は金融収益−金融費用、税は負値で保持する。
const cumulativeByYear = [
  { fiscalYear: 2023, financeNet: [7_982, 11_720, 8_978, 11_651], incomeTax: [-85_589, -176_263, -267_642, -324_661] },
  { fiscalYear: 2024, financeNet: [8_082, -11_459, -6_669, -19_513], incomeTax: [-91_001, -174_706, -267_944, -337_573] },
  { fiscalYear: 2025, financeNet: [-3_635, 6_158, 3_799, -5_485], incomeTax: [-78_708, -165_959, -261_063, -337_243] },
  { fiscalYear: 2026, financeNet: [-5_689, -15_582], incomeTax: [-87_009, -186_371] },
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

export const kddiEarningsAdjustmentQuarterlyData = buildEarningsAdjustmentQuarterlyData({
  records,
  displayPeriodIds,
  labelFor,
  latestNote: "2027年3月期はQ2まで公表済み",
  chart,
});

// 調整後支払利息（推計）: 支払利息（CF調整項目）の累計を単独化し、
// -(単独利息 - 年次リース金利/4) とする。2027年3月期は2026年3月期の年額を仮置きする。
const interestCumulativeByYear = [
  { fiscalYear: 2023, values: [1_714, 3_839, 6_235, 8_813] },
  { fiscalYear: 2024, values: [2_998, 7_277, 12_006, 17_726] },
  { fiscalYear: 2025, values: [5_642, 12_212, 19_172, 28_167] },
  { fiscalYear: 2026, values: [10_307, 22_362] },
];

const leaseInterestAnnualByFiscalYear: Readonly<Record<number, number>> = {
  2023: 3_313,
  2024: 5_089,
  2025: 8_967,
  2026: 8_967,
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

export const kddiAdjustedInterestSources: readonly SourceRef[] = [
  ...Object.values(SOURCES),
  {
    label: "2025年3月期 有価証券報告書（リース負債に係る金利費用）",
    url: "https://disclosure2dl.edinet-fsa.go.jp/searchdocument/pdf/S100VXGZ.pdf",
    retrievedAt: RETRIEVED_AT,
    docType: "その他",
  },
  {
    label: "2026年3月期 有価証券報告書（リース負債に係る金利費用）",
    url: "https://disclosure2dl.edinet-fsa.go.jp/searchdocument/pdf/S100YKG2.pdf",
    retrievedAt: RETRIEVED_AT,
    docType: "その他",
  },
];

export const kddiAdjustedInterestSeries: readonly QuarterlyChartSeries<PeriodId>[] = [{
  key: "kddi-adjusted-interest-estimate",
  label: "調整後支払利息（推計）",
  unit: "百万円",
  points: adjustedInterestPoints,
  note: "営業CF調整項目の支払利息から推定したリース負債金利を控除した推計値です。四半期のリース金利は有価証券報告書の年額を4等分し、2027年3月期は2026年3月期の年額を仮置きしています。金融事業を含む連結CF項目に基づく推計で、非金融事業の現金支払利息の実績ではありません。",
  chart,
  latestNote: chart.latestNote,
  sources: kddiAdjustedInterestSources,
}];

export const kddiAdjustedInterestMovingAverageSeries: readonly QuarterlyChartMovingAverageSeries<PeriodId>[] = [{
  key: "kddi-adjusted-interest-estimate",
  label: "調整後支払利息（推計）",
  unit: "百万円",
  points: adjustedInterestMovingAveragePoints,
}];
