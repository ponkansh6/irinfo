import type { SourceRef } from "@/lib/data/schema";
import {
  cumulativeRecordSchema,
  buildFcfSeries,
  buildFcfMovingAverageSeries,
  buildQuarterlyMovingAverageSeries,
  defaultNttQuarterlyConfig,
  type CumulativeCashFlowValues,
  type CumulativePeriodId,
  type CumulativeRecord,
  type FcfPoint,
  type FcfSeries,
  type FcfMovingAveragePoint,
  type QuarterlyMetricKey,
  type QuarterlyConfig,
  type QuarterPeriodId,
  quarterPeriodIds,
} from "@/lib/data/quarterly";
import {
  nttHistoryPeriodIds,
  CUMULATIVE_VALUES as nttHistoryCumulativeValues,
  CASH_FLOW_VALUES as nttHistoryCashFlowValues,
  SOURCES as nttHistorySources,
} from "./ntt-quarterly-history";

const RETRIEVED_AT = "2026-11-26";

function source(label: string, url: string): SourceRef {
  return { label, url, retrievedAt: RETRIEVED_AT, docType: "決算短信" };
}

const SOURCES = {
  "fy2024-q1": source(
    "2024年度 第1四半期決算短信",
    "https://group.ntt/jp/ir/library/results/2024/pdf/fy2024q1kessan0807.pdf",
  ),
  "fy2024-q2": source(
    "2024年度 第2四半期（中間期）決算短信",
    "https://group.ntt/jp/ir/library/results/2024/pdf/fy2024q2kessan1107.pdf",
  ),
  "fy2024-q3": source(
    "2024年度 第3四半期決算短信",
    "https://group.ntt/jp/ir/library/results/2024/pdf/fy2024q3kessan0207.pdf",
  ),
  "fy2024-q4": source(
    "2024年度 通期決算短信",
    "https://group.ntt/jp/ir/library/results/2024/pdf/fy2024q4kessan0509.pdf",
  ),
  "fy2025-q1": source(
    "2025年度 第1四半期決算短信",
    "https://group.ntt/jp/ir/library/results/2025/pdf/fy2025q1kessan0806.pdf",
  ),
  "fy2025-q2": source(
    "2025年度 第2四半期（中間期）決算短信",
    "https://group.ntt/jp/ir/library/results/2025/pdf/fy2025q2kessan1104.pdf",
  ),
  "fy2025-q3": source(
    "2025年度 第3四半期決算短信",
    "https://group.ntt/jp/ir/library/results/2025/pdf/fy2025q3kessan0205.pdf",
  ),
  "fy2025-q4": source(
    "2025年度 通期決算短信",
    "https://group.ntt/jp/ir/library/results/2025/pdf/fy2025q4kessan0508.pdf",
  ),
  "fy2026-q1": source(
    "2026年度 第1四半期決算短信",
    "https://group.ntt/jp/ir/library/results/2026/pdf/fy2026q1kessan0806.pdf",
  ),
  "fy2026-q2": source(
    "2026年度 第2四半期 決算短信",
    "https://group.ntt/jp/ir/library/results/2026/pdf/fy2026q2kessan1104.pdf",
  ),
} as const;

const CUMULATIVE_VALUES: Record<
  CumulativePeriodId,
  Record<QuarterlyMetricKey, number>
> = {
  "fy2024-q1": {
    operatingRevenue: 3_240_023,
    operatingIncome: 435_817,
    netIncomeAttributableToOwners: 274_136,
  },
  "fy2024-q2": {
    operatingRevenue: 6_590_625,
    operatingIncome: 920_255,
    netIncomeAttributableToOwners: 554_792,
  },
  "fy2024-q3": {
    operatingRevenue: 10_049_724,
    operatingIncome: 1_399_233,
    netIncomeAttributableToOwners: 850_691,
  },
  "fy2024-q4": {
    operatingRevenue: 13_704_727,
    operatingIncome: 1_649_571,
    netIncomeAttributableToOwners: 1_000_016,
  },
  "fy2025-q1": {
    operatingRevenue: 3_262_039,
    operatingIncome: 405_193,
    netIncomeAttributableToOwners: 259_714,
  },
  "fy2025-q2": {
    operatingRevenue: 6_772_713,
    operatingIncome: 945_029,
    netIncomeAttributableToOwners: 595_651,
  },
  "fy2025-q3": {
    operatingRevenue: 10_421_038,
    operatingIncome: 1_457_145,
    netIncomeAttributableToOwners: 926_060,
  },
  "fy2025-q4": {
    operatingRevenue: 14_409_121,
    operatingIncome: 1_706_221,
    netIncomeAttributableToOwners: 1_037_032,
  },
  "fy2026-q1": {
    operatingRevenue: 3_617_707,
    operatingIncome: 425_149,
    netIncomeAttributableToOwners: 274_830,
  },
  "fy2026-q2": {
    operatingRevenue: 7_362_154,
    operatingIncome: 830_073,
    netIncomeAttributableToOwners: 500_193,
  },
};

const METRIC_KEYS: readonly QuarterlyMetricKey[] = [
  "operatingRevenue",
  "operatingIncome",
  "netIncomeAttributableToOwners",
];

export const nttCumulativeRecords: readonly CumulativeRecord[] = (
  Object.keys(CUMULATIVE_VALUES) as CumulativePeriodId[]
).flatMap((periodId) =>
  METRIC_KEYS.map((metricKey) =>
    cumulativeRecordSchema.parse({
      periodId,
      metricKey,
      cumulativeValue: CUMULATIVE_VALUES[periodId][metricKey],
      unit: "百万円",
      source: SOURCES[periodId as keyof typeof SOURCES],
    }),
  ),
);

export const nttCumulativeSources = SOURCES;

export const CASH_FLOW_VALUES = {
  "fy2024-q1": { operatingCashFlow: 195_134, investingCashFlow: -585_818, capitalExpenditures: 566_096 },
  "fy2024-q2": { operatingCashFlow: 1_121_366, investingCashFlow: -943_536, capitalExpenditures: 1_004_506 },
  "fy2024-q3": { operatingCashFlow: 1_078_585, investingCashFlow: -1_464_415, capitalExpenditures: 1_533_605 },
  "fy2024-q4": { operatingCashFlow: 2_364_031, investingCashFlow: -1_999_644, capitalExpenditures: 2_132_292 },
  "fy2025-q1": { operatingCashFlow: 526_255, investingCashFlow: -608_185, capitalExpenditures: 590_761 },
  "fy2025-q2": { operatingCashFlow: 977_750, investingCashFlow: -1_226_690, capitalExpenditures: 1_007_274 },
  "fy2025-q3": { operatingCashFlow: 957_382, investingCashFlow: -474_048, capitalExpenditures: 1_658_787 },
  "fy2025-q4": { operatingCashFlow: 1_485_190, investingCashFlow: -1_023_424, capitalExpenditures: 2_255_732 },
  "fy2026-q1": { operatingCashFlow: 574_494, investingCashFlow: -673_441, capitalExpenditures: 630_294 },
  "fy2026-q2": { operatingCashFlow: 46_362, investingCashFlow: -1_410_334, capitalExpenditures: 1_218_161 },
} as const;

export function getFreeCashFlowSeries(): FcfSeries {
  return createNttFcfSeries(quarterPeriodIds);
}

export type { FcfPoint, FcfSeries };
export { getQuarterlySeries } from "@/lib/data/quarterly";

import { getQuarterlySeries as buildQuarterlySeries } from "@/lib/data/quarterly";

export const nttQuarterlySeries = buildQuarterlySeries(nttCumulativeRecords);

const nttAllPeriodIds = [
  ...nttHistoryPeriodIds,
  ...quarterPeriodIds,
] as const;
type NttAllPeriodId = (typeof nttAllPeriodIds)[number];

const NTT_FY2024_Q2_RECEIVABLE_COMPARISON_SOURCE: SourceRef = {
  label: "2024年度 第2四半期（中間期）決算短信（2023年度比較情報）",
  url: "https://group.ntt/jp/ir/library/results/2024/pdf/fy2024q2kessan1107.pdf",
  retrievedAt: RETRIEVED_AT,
  docType: "決算短信",
};

const nttAllSources: Record<NttAllPeriodId, SourceRef> = {
  ...nttHistorySources,
  "fy2023-q2": NTT_FY2024_Q2_RECEIVABLE_COMPARISON_SOURCE,
  ...SOURCES,
};

const NTT_FY2026_Q2_BANK_ADJUSTMENT_SOURCE: SourceRef = {
  label: "2026年度 第2四半期（中間期）半期報告書",
  url: "https://group.ntt/jp/ir/library/yuho/2026/pdf/42hanki.pdf#page=22",
  retrievedAt: RETRIEVED_AT,
  docType: "その他",
};

export const nttQuarterlyMovingAverageSources = [
  ...Object.values(nttHistorySources),
  NTT_FY2024_Q2_RECEIVABLE_COMPARISON_SOURCE,
  NTT_FY2026_Q2_BANK_ADJUSTMENT_SOURCE,
];

const nttHistoryCumulativeRecords: readonly CumulativeRecord[] = nttHistoryPeriodIds.flatMap(
  (periodId) =>
    METRIC_KEYS.map((metricKey) =>
      cumulativeRecordSchema.parse({
        periodId,
        metricKey,
        cumulativeValue: nttHistoryCumulativeValues[periodId][metricKey],
        unit: "百万円",
        source: nttHistorySources[periodId],
      }),
    ),
);

const nttAllCumulativeRecords = [
  ...nttHistoryCumulativeRecords,
  ...nttCumulativeRecords,
];

const nttAllQuarterlyConfig: QuarterlyConfig<NttAllPeriodId> = {
  ...defaultNttQuarterlyConfig,
  periodIds: nttAllPeriodIds,
  labelFor: (periodId) => {
    const [fiscalYear, quarterText] = periodId.split("-");
    const quarter = Number(quarterText.replace("q", ""));
    return `${fiscalYear.replace("fy", "")}年度Q${quarter}`;
  },
  previousCumulativePeriodId: (periodId) => {
    const [fiscalYear, quarterText] = periodId.split("-");
    const quarter = Number(quarterText.replace("q", ""));
    return quarter === 1
      ? null
      : `${fiscalYear}-q${quarter - 1}` as NttAllPeriodId;
  },
};

const nttHistoryQuarterlySeries = buildQuarterlySeries(
  nttAllCumulativeRecords,
  nttAllQuarterlyConfig,
);

export const nttQuarterlyMovingAverageSeries = buildQuarterlyMovingAverageSeries(
  nttHistoryQuarterlySeries,
  nttQuarterlySeries,
);

const nttAllCashFlowValues: Record<
  NttAllPeriodId,
  CumulativeCashFlowValues
> = {
  ...nttHistoryCashFlowValues,
  ...CASH_FLOW_VALUES,
};

const NTT_BANK_ADJUSTMENT_PERIOD_IDS = [
  "fy2025-q3",
  "fy2025-q4",
  "fy2026-q1",
  "fy2026-q2",
] as const;

type NttBankAdjustmentPeriodId = (typeof NTT_BANK_ADJUSTMENT_PERIOD_IDS)[number];

const NTT_BANK_CASH_FLOW_CUMULATIVE_VALUES: Record<
  NttBankAdjustmentPeriodId,
  { lending: number; deposits: number; borrowings: number }
> = {
  "fy2025-q3": { lending: -441_816, deposits: 304_088, borrowings: 197_628 },
  "fy2025-q4": { lending: -1_009_907, deposits: 1_347, borrowings: 451_109 },
  "fy2026-q1": { lending: -232_772, deposits: 457_823, borrowings: -256_273 },
  "fy2026-q2": { lending: -388_855, deposits: 306_499, borrowings: 13_363 },
};

// Cumulative signed totals for operating/other receivables and non-current
// handset installment receivables, respectively, from NTT filings.
const NTT_RECEIVABLE_CASH_FLOW_CUMULATIVE_VALUES: Record<
  NttAllPeriodId,
  { operatingAndOther: number; nonCurrentHandsetInstallments: number }
> = {
  "fy2023-q1": { operatingAndOther: 377_886, nonCurrentHandsetInstallments: -54_086 },
  "fy2023-q2": { operatingAndOther: -25_569, nonCurrentHandsetInstallments: -130_914 },
  "fy2023-q3": { operatingAndOther: -162_195, nonCurrentHandsetInstallments: -193_376 },
  "fy2023-q4": { operatingAndOther: -318_431, nonCurrentHandsetInstallments: -268_085 },
  "fy2024-q1": { operatingAndOther: 426_040, nonCurrentHandsetInstallments: -62_974 },
  "fy2024-q2": { operatingAndOther: 473_040, nonCurrentHandsetInstallments: -104_491 },
  "fy2024-q3": { operatingAndOther: -138_387, nonCurrentHandsetInstallments: -161_769 },
  "fy2024-q4": { operatingAndOther: -71_250, nonCurrentHandsetInstallments: -178_734 },
  "fy2025-q1": { operatingAndOther: 448_028, nonCurrentHandsetInstallments: -22_265 },
  "fy2025-q2": { operatingAndOther: 217_830, nonCurrentHandsetInstallments: -38_010 },
  "fy2025-q3": { operatingAndOther: -677_644, nonCurrentHandsetInstallments: -67_657 },
  "fy2025-q4": { operatingAndOther: -634_672, nonCurrentHandsetInstallments: -83_735 },
  "fy2026-q1": { operatingAndOther: 543_538, nonCurrentHandsetInstallments: -15_220 },
  "fy2026-q2": { operatingAndOther: -711_602, nonCurrentHandsetInstallments: -22_245 },
};

const nttReceivablesBankAdjustedCashFlowValues = {
  ...nttAllCashFlowValues,
  ...Object.fromEntries(
    nttAllPeriodIds.map((periodId) => {
      const cashFlow = nttAllCashFlowValues[periodId];
      const receivables = NTT_RECEIVABLE_CASH_FLOW_CUMULATIVE_VALUES[periodId];
      const bankItems = NTT_BANK_ADJUSTMENT_PERIOD_IDS.includes(
        periodId as NttBankAdjustmentPeriodId,
      )
        ? NTT_BANK_CASH_FLOW_CUMULATIVE_VALUES[periodId as NttBankAdjustmentPeriodId]
        : { lending: 0, deposits: 0, borrowings: 0 };
      return [periodId, {
        ...cashFlow,
        operatingCashFlow: cashFlow.operatingCashFlow
          - receivables.operatingAndOther
          - receivables.nonCurrentHandsetInstallments
          - bankItems.lending
          - bankItems.deposits
          - bankItems.borrowings,
      }];
    }),
  ),
} as Record<NttAllPeriodId, CumulativeCashFlowValues>;

function createNttFcfSeries<PId extends NttAllPeriodId>(periodIds: readonly PId[]): FcfSeries<PId> {
  return createNttFcfSeriesWithValues(periodIds, nttAllCashFlowValues);
}

function createNttFcfSeriesWithValues<PId extends NttAllPeriodId>(
  periodIds: readonly PId[],
  cashFlowValues: Record<NttAllPeriodId, CumulativeCashFlowValues>,
): FcfSeries<PId> {
  return buildFcfSeries({
    periodIds,
    cashFlowValues,
    sources: nttAllSources,
    labelFor: (periodId) => {
      const [fiscalYear, quarterText] = periodId.split("-");
      const quarter = Number(quarterText.replace("q", "")) as 1 | 2 | 3 | 4;
      return `${fiscalYear.replace("fy", "")}年度Q${quarter}`;
    },
    note: "営業活動によるCF − 設備投資（有形・無形・投資不動産の取得）",
    chart: defaultNttQuarterlyConfig.chart,
    latestNote: "2026年度はQ2まで公表済み",
  });
}

export function getFreeCashFlowMovingAverageSeries(): readonly FcfMovingAveragePoint<QuarterPeriodId>[] {
  const historyFcf = createNttFcfSeries(nttAllPeriodIds);
  const displayFcf = getFreeCashFlowSeries();
  return buildFcfMovingAverageSeries(
    historyFcf.points,
    displayFcf.points,
  );
}

export function getNttReceivablesBankAdjustedFreeCashFlowMovingAverageSeries(): readonly FcfMovingAveragePoint<QuarterPeriodId>[] {
  const adjustedHistoryFcf = createNttFcfSeriesWithValues(
    nttAllPeriodIds,
    nttReceivablesBankAdjustedCashFlowValues,
  );
  const displayFcf = getFreeCashFlowSeries();
  return buildFcfMovingAverageSeries(adjustedHistoryFcf.points, displayFcf.points);
}

export function nttComparisonHistory() {
  const history = nttHistoryQuarterlySeries;
  const cash = createNttFcfSeries(nttAllPeriodIds).points;
  const adjusted = createNttFcfSeriesWithValues(nttAllPeriodIds, nttReceivablesBankAdjustedCashFlowValues).points;
  return {
    metrics: buildQuarterlyMovingAverageSeries(history, history),
    cash: buildFcfMovingAverageSeries(cash, cash),
    adjusted: buildFcfMovingAverageSeries(adjusted, adjusted),
  };
}
