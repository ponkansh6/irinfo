import type { QuarterlyEarningsAdjustmentRecord } from "@/lib/data/quarterly";
import type { SourceRef } from "@/lib/data/schema";
import { KESSAN_BASE_URL, RETRIEVED_AT } from "./rakuten";
import { buildEarningsAdjustmentQuarterlyData } from "./earnings-adjustment-quarterly";

type PeriodId = `fy${number}-q${1 | 2 | 3 | 4}`;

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
