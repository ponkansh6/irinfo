import type { QuarterlyEarningsAdjustmentRecord } from "@/lib/data/quarterly";
import type { SourceRef } from "@/lib/data/schema";
import type { QuarterlyChartMovingAverageSeries, QuarterlyChartSeries, QuarterlyMovingAveragePoint } from "@/lib/data/quarterly";
import { KESSAN_BASE_URL, RETRIEVED_AT } from "./rakuten";
import { buildEarningsAdjustmentQuarterlyData } from "./earnings-adjustment-quarterly";

type PeriodId = `fy${number}-q${1 | 2 | 3 | 4}`;

function buildFourQuarterMovingAveragePoints<Id extends string>(
  points: readonly QuarterlyMovingAveragePoint<Id>[],
): readonly QuarterlyMovingAveragePoint<Id>[] {
  return points.map((point, index) => {
    const window = points.slice(index - 3, index + 1);
    return { ...point, value: window.length === 4 ? window.reduce((sum, item) => sum + (item.value ?? 0), 0) / 4 : null };
  });
}

function buildAdjustedInterestPoints(
  cumulativeByYear: readonly (readonly number[])[],
  annualLeaseInterest: readonly number[],
  cumulativeOtherInterestByYear?: readonly (readonly number[])[],
  yearSuffix: "年" | "年度" = "年",
): readonly QuarterlyMovingAveragePoint<PeriodId>[] {
  const periods = cumulativeByYear.flatMap((values, yearIndex) => values.map((cumulative, quarterIndex) => ({
    year: 2024 + yearIndex,
    quarter: quarterIndex + 1,
    cumulative,
    otherInterest: cumulativeOtherInterestByYear?.[yearIndex][quarterIndex] ?? 0,
    leaseQuarter: annualLeaseInterest[yearIndex] / 4,
  })));
  return periods.map((period, index) => {
    const previous = period.quarter === 1 ? undefined : periods[index - 1];
    const quarterInterest = period.cumulative - (previous?.cumulative ?? 0);
    const quarterOtherInterest = period.otherInterest - (previous?.otherInterest ?? 0);
    return {
      periodId: `fy${period.year}-q${period.quarter}` as PeriodId,
      label: `${period.year}${yearSuffix} Q${period.quarter}`,
      fiscalYear: period.year,
      quarter: period.quarter as 1 | 2 | 3 | 4,
      value: -(quarterInterest - quarterOtherInterest - period.leaseQuarter),
      unit: "百万円",
    };
  });
}

function rakutenSource(year: number, quarter: number): SourceRef {
  const code = `${String(year).slice(-2)}Q${quarter}`;
  return {
    label: quarter === 4
      ? `${year}年12月期 通期決算短信`
      : `${year}年12月期 第${quarter}四半期決算短信`,
    url: `${KESSAN_BASE_URL}${code}tanshin_J.pdf`,
    retrievedAt: year === 2023 ? "2026-12-08" : RETRIEVED_AT,
    docType: "決算短信",
  };
}

function nttSource(year: number, quarter: number): SourceRef {
  const labels = ["", "第1四半期決算短信", "第2四半期（中間期）決算短信", "第3四半期決算短信", "通期決算短信"];
  const suffixByYear: Record<number, readonly string[]> = {
    2023: ["", "0809", "1107", "0208", "0510"],
    2024: ["", "0807", "1107", "0207", "0509"],
    2025: ["", "0806", "1104", "0205", "0508"],
    2026: ["", "0806", "1104"],
  };
  return {
    label: `${year}年度 ${labels[quarter]}`,
    url: `https://group.ntt/jp/ir/library/results/${year}/pdf/fy${year}q${quarter}kessan${suffixByYear[year][quarter]}.pdf`,
    retrievedAt: year === 2023 ? "2026-12-08" : "2026-11-26",
    docType: "決算短信",
  };
}

function rakutenRecord(
  year: number,
  quarter: 1 | 2 | 3 | 4,
  cumulativeFinanceNet: number,
  cumulativeIncomeTax: number,
): QuarterlyEarningsAdjustmentRecord<PeriodId> {
  return {
    periodId: `fy${year}-q${quarter}`,
    cumulativeFinanceNet,
    cumulativeIncomeTax,
    source: rakutenSource(year, quarter),
  };
}

function nttRecord(
  year: number,
  quarter: 1 | 2 | 3 | 4,
  cumulativeFinanceNet: number,
  cumulativeIncomeTax: number,
): QuarterlyEarningsAdjustmentRecord<PeriodId> {
  return {
    periodId: `fy${year}-q${quarter}`,
    cumulativeFinanceNet,
    cumulativeIncomeTax,
    source: nttSource(year, quarter),
  };
}

// Financial figures are signed contributions to attributable profit, in millions of yen.
// The period tables keep cumulative reported figures so quarter-only values can be derived.
const rakutenRecords: readonly QuarterlyEarningsAdjustmentRecord<PeriodId>[] = [
  rakutenRecord(2023, 1, -2_576, -3_217),
  rakutenRecord(2023, 2, 11_258, -14_346),
  rakutenRecord(2023, 3, 10_157, -21_944),
  rakutenRecord(2023, 4, 8_847, -111_794),
  rakutenRecord(2024, 1, 6_606, -7_372),
  rakutenRecord(2024, 2, 11_910, -17_797),
  rakutenRecord(2024, 3, -40_043, -29_057),
  rakutenRecord(2024, 4, -27_666, -145_762),
  rakutenRecord(2025, 1, -30_802, -16_044),
  rakutenRecord(2025, 2, -54_664, -35_710),
  rakutenRecord(2025, 3, -51_528, -55_909),
  rakutenRecord(2025, 4, -36_046, -93_663),
  rakutenRecord(2026, 1, -12_083, -19_133),
  rakutenRecord(2026, 2, -31_522, 7_546),
  rakutenRecord(2026, 3, -69_099, -41_301),
];

const nttRecords: readonly QuarterlyEarningsAdjustmentRecord<PeriodId>[] = [
  nttRecord(2023, 1, 95_721, -187_371),
  nttRecord(2023, 2, 73_898, -341_633),
  nttRecord(2023, 3, 47_662, -502_082),
  nttRecord(2023, 4, 33_341, -635_338),
  nttRecord(2024, 1, -15_828, -140_611),
  nttRecord(2024, 2, -59_048, -289_288),
  nttRecord(2024, 3, -82_706, -435_074),
  nttRecord(2024, 4, -110_363, -482_261),
  nttRecord(2025, 1, -25_663, -119_073),
  nttRecord(2025, 2, -74_811, -263_989),
  nttRecord(2025, 3, -113_282, -409_226),
  nttRecord(2025, 4, -165_563, -499_285),
  nttRecord(2026, 1, -27_282, -137_241),
  nttRecord(2026, 2, -98_377, -251_907),
];

const RAKUTEN_DISPLAY_PERIODS: readonly PeriodId[] = [
  "fy2024-q1", "fy2024-q2", "fy2024-q3", "fy2024-q4",
  "fy2025-q1", "fy2025-q2", "fy2025-q3", "fy2025-q4",
  "fy2026-q1", "fy2026-q2", "fy2026-q3",
];

const NTT_DISPLAY_PERIODS: readonly PeriodId[] = [
  "fy2024-q1", "fy2024-q2", "fy2024-q3", "fy2024-q4",
  "fy2025-q1", "fy2025-q2", "fy2025-q3", "fy2025-q4",
  "fy2026-q1", "fy2026-q2",
];

export const rakutenEarningsAdjustmentQuarterlyData = buildEarningsAdjustmentQuarterlyData({
  records: rakutenRecords,
  displayPeriodIds: RAKUTEN_DISPLAY_PERIODS,
  labelFor: (periodId) => `${periodId.slice(2, 6)}年Q${periodId.slice(-1)}`,
  yearSuffix: "年",
  latestNote: "2026年12月期Q3まで公表済みです。",
});

export const nttEarningsAdjustmentQuarterlyData = buildEarningsAdjustmentQuarterlyData({
  records: nttRecords,
  displayPeriodIds: NTT_DISPLAY_PERIODS,
  labelFor: (periodId) => `${periodId.slice(2, 6)}年度Q${periodId.slice(-1)}`,
  latestNote: "2026年度Q2まで公表済みです。",
});

// Adjusted interest is an estimate. Lease interest is available annually only, so
// the 2026 quarterly adjustment provisionally uses FY2025's annual amount.
const adjustedInterestCumulative = [
  [16_927, 37_436, 60_112, 84_782],
  [21_831, 43_097, 64_804, 86_680],
  [21_432, 42_758, 64_603],
] as const;
const lyftInterestCumulative = [
  [267, 551, 826, 1_053],
  [110, 216, 307, 307],
  [0, 0, 0],
] as const;
const leaseInterestAnnual = [10_630, 11_939, 11_939] as const;
const adjustedInterestPoints = buildAdjustedInterestPoints(adjustedInterestCumulative, leaseInterestAnnual, lyftInterestCumulative);
const adjustedInterestPeriods = adjustedInterestCumulative.flatMap((yearValues, yearIndex) =>
  yearValues.map((_, quarterIndex) => ({ year: 2024 + yearIndex, quarter: quarterIndex + 1 as 1 | 2 | 3 | 4 })),
);
export const rakutenAdjustedInterestSources: SourceRef[] = adjustedInterestPeriods.map(({ year, quarter }) => rakutenSource(year, quarter));
rakutenAdjustedInterestSources.push({
  label: "2025年12月期 有価証券報告書（リース負債の金利費用）",
  url: "https://disclosure2dl.edinet-fsa.go.jp/searchdocument/pdf/S100XTNW.pdf",
  retrievedAt: RETRIEVED_AT,
  docType: "その他",
});
const adjustedInterestChart = {
  yearGroups: [
    { label: "2024", suffix: "年", startIndex: 0, endIndex: 4 },
    { label: "2025", suffix: "年", startIndex: 4, endIndex: 8 },
    { label: "2026", suffix: "年", startIndex: 8, endIndex: 11 },
  ],
  rangeLabel: "2024年Q1〜2026年Q3",
  latestNote: "2026年Q3まで。リース利息は2025年額を仮置き",
} as const;
export const rakutenAdjustedInterestSeries: readonly QuarterlyChartSeries<PeriodId>[] = [{
  key: "rakuten-adjusted-interest-estimate",
  label: "調整後支払利息（推計）",
  unit: "百万円",
  points: adjustedInterestPoints,
  note: "金融費用の支払利息からLyft関連金利費用とリース負債の金利費用を控除した推計値。四半期のリース金利は年額を4等分し、2026年は2025年額を仮置きしています。金融事業以外の現金支払利息の実績を示すものではありません。",
  chart: adjustedInterestChart,
  latestNote: adjustedInterestChart.latestNote,
  sources: rakutenAdjustedInterestSources,
}];
const adjustedInterestMovingAveragePoints = buildFourQuarterMovingAveragePoints(adjustedInterestPoints);
export const rakutenAdjustedInterestMovingAverageSeries: readonly QuarterlyChartMovingAverageSeries<PeriodId>[] = [{
  key: "rakuten-adjusted-interest-estimate",
  label: "調整後支払利息（推計）",
  unit: "百万円",
  points: adjustedInterestMovingAveragePoints,
}];

const nttInterestCumulative = [
  [35_263, 72_989, 110_428, 149_015],
  [42_389, 100_243, 158_521, 226_649],
  [65_021, 139_932],
] as const;
const nttLeaseInterestAnnual = [20_190, 21_156, 21_156] as const;
const nttAdjustedInterestPoints = buildAdjustedInterestPoints(nttInterestCumulative, nttLeaseInterestAnnual, undefined, "年度");
const nttAdjustedInterestPeriods = nttInterestCumulative.flatMap((yearValues, yearIndex) =>
  yearValues.map((_, quarterIndex) => ({ year: 2024 + yearIndex, quarter: quarterIndex + 1 as 1 | 2 | 3 | 4 })),
);
export const nttAdjustedInterestSources: SourceRef[] = nttAdjustedInterestPeriods.map(({ year, quarter }) => nttSource(year, quarter));
nttAdjustedInterestSources.push({
  label: "2025年度 有価証券報告書（支払利息・リース負債）",
  url: "https://group.ntt/jp/ir/library/yuho/2025/pdf/41yuho.pdf#page=207",
  retrievedAt: "2026-12-12",
  docType: "その他",
});
const nttAdjustedInterestChart = {
  yearGroups: [
    { label: "2024", suffix: "年度", startIndex: 0, endIndex: 4 },
    { label: "2025", suffix: "年度", startIndex: 4, endIndex: 8 },
    { label: "2026", suffix: "年度", startIndex: 8, endIndex: 10 },
  ],
  rangeLabel: "2024年度Q1〜2026年度Q2",
  latestNote: "2026年度Q2まで。リース利息は2025年度額を仮置き",
} as const;
export const nttAdjustedInterestSeries: readonly QuarterlyChartSeries<PeriodId>[] = [{
  key: "ntt-adjusted-interest-estimate",
  label: "調整後支払利息（推計）",
  unit: "百万円",
  points: nttAdjustedInterestPoints,
  note: "営業CF調整項目の支払利息から推定したリース負債金利を控除しています。四半期リース金利は有価証券報告書の年額を4等分し、2026年度は2025年度額を仮置きしています。金融事業を含む連結CF項目を用いた推計で、非金融事業の現金支払利息の実績ではありません。",
  chart: nttAdjustedInterestChart,
  latestNote: nttAdjustedInterestChart.latestNote,
  sources: nttAdjustedInterestSources,
}];
const nttAdjustedInterestMovingAveragePoints = buildFourQuarterMovingAveragePoints(nttAdjustedInterestPoints);
export const nttAdjustedInterestMovingAverageSeries: readonly QuarterlyChartMovingAverageSeries<PeriodId>[] = [{
  key: "ntt-adjusted-interest-estimate",
  label: "調整後支払利息（推計）",
  unit: "百万円",
  points: nttAdjustedInterestMovingAveragePoints,
}];
