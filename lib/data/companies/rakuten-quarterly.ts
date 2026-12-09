import type { SourceRef } from "@/lib/data/schema";
import {
  cumulativeRecordSchema,
  getQuarterlySeries,
  buildFcfSeries,
  buildFcfMovingAverageSeries,
  buildQuarterlyMovingAverageSeries,
  quarterHistoryPeriodIds,
  type CumulativeCashFlowValues,
  type CumulativeRecord,
  type QuarterlyConfig,
  type QuarterlyMetricKey,
  type FcfSeries,
  type FcfMovingAveragePoint,
} from "@/lib/data/quarterly";
import { KESSAN_BASE_URL, RETRIEVED_AT } from "./rakuten";
import {
  RAKUTEN_CUMULATIVE_OPERATING_RECEIVABLES,
  rakutenFinancialCashFlowItemsTotal,
} from "./rakuten-fcf-financial-items";
import {
  rakutenHistoryPeriodIds,
  CUMULATIVE_VALUES as rakutenHistoryCumulativeValues,
  CASH_FLOW_VALUES as rakutenHistoryCashFlowValues,
  SOURCES as rakutenHistorySources,
} from "./rakuten-quarterly-history";

export const rakutenQuarterPeriodIds = [
  "fy2024-q1",
  "fy2024-q2",
  "fy2024-q3",
  "fy2024-q4",
  "fy2025-q1",
  "fy2025-q2",
  "fy2025-q3",
  "fy2025-q4",
  "fy2026-q1",
  "fy2026-q2",
  "fy2026-q3",
] as const;

export type RakutenQuarterPeriodId = (typeof rakutenQuarterPeriodIds)[number];
type RakutenAllPeriodId = (typeof rakutenHistoryPeriodIds)[number] | RakutenQuarterPeriodId;

function source(code: string, label: string): SourceRef {
  return {
    label,
    url: `${KESSAN_BASE_URL}${code}tanshin_J.pdf`,
    retrievedAt: RETRIEVED_AT,
    docType: "決算短信",
  };
}

const SOURCES: Record<RakutenQuarterPeriodId, SourceRef> = {
  "fy2024-q1": source("24Q1", "2024年12月期 第1四半期決算短信"),
  "fy2024-q2": source("24Q2", "2024年12月期 第2四半期決算短信"),
  "fy2024-q3": source("24Q3", "2024年12月期 第3四半期決算短信"),
  "fy2024-q4": source("24Q4", "2024年12月期 通期決算短信"),
  "fy2025-q1": source("25Q1", "2025年12月期 第1四半期決算短信"),
  "fy2025-q2": source("25Q2", "2025年12月期 第2四半期決算短信"),
  "fy2025-q3": source("25Q3", "2025年12月期 第3四半期決算短信"),
  "fy2025-q4": source("25Q4", "2025年12月期 通期決算短信"),
  "fy2026-q1": source("26Q1", "2026年12月期 第1四半期決算短信"),
  "fy2026-q2": source("26Q2", "2026年12月期 第2四半期決算短信"),
  "fy2026-q3": source("26Q3", "2026年12月期 第3四半期決算短信"),
};

const CUMULATIVE_VALUES: Record<
  RakutenQuarterPeriodId,
  Record<QuarterlyMetricKey, number>
> = {
  "fy2024-q1": {
    operatingRevenue: 513_624,
    operatingIncome: -33_272,
    netIncomeAttributableToOwners: -42_394,
  },
  "fy2024-q2": {
    operatingRevenue: 1_050_908,
    operatingIncome: -51_603,
    netIncomeAttributableToOwners: -75_962,
  },
  "fy2024-q3": {
    operatingRevenue: 1_617_621,
    operatingIncome: -51_066,
    netIncomeAttributableToOwners: -150_358,
  },
  "fy2024-q4": {
    operatingRevenue: 2_279_233,
    operatingIncome: 52_975,
    netIncomeAttributableToOwners: -162_442,
  },
  "fy2025-q1": {
    operatingRevenue: 562_704,
    operatingIncome: -15_444,
    netIncomeAttributableToOwners: -73_471,
  },
  "fy2025-q2": {
    operatingRevenue: 1_159_073,
    operatingIncome: -6_610,
    netIncomeAttributableToOwners: -124_435,
  },
  "fy2025-q3": {
    operatingRevenue: 1_787_635,
    operatingIncome: 1_346,
    netIncomeAttributableToOwners: -151_294,
  },
  "fy2025-q4": {
    operatingRevenue: 2_496_575,
    operatingIncome: 14_382,
    netIncomeAttributableToOwners: -177_886,
  },
  "fy2026-q1": {
    operatingRevenue: 643_583,
    operatingIncome: 30_394,
    netIncomeAttributableToOwners: -18_648,
  },
  "fy2026-q2": {
    operatingRevenue: 1_309_052,
    operatingIncome: 50_440,
    netIncomeAttributableToOwners: -10_941,
  },
  "fy2026-q3": {
    operatingRevenue: 2_006_118,
    operatingIncome: 89_924,
    netIncomeAttributableToOwners: -73_638,
  },
};

const METRIC_KEYS: readonly QuarterlyMetricKey[] = [
  "operatingRevenue",
  "operatingIncome",
  "netIncomeAttributableToOwners",
];

export const rakutenCumulativeRecords: readonly CumulativeRecord[] = rakutenQuarterPeriodIds.flatMap(
  (periodId) =>
    METRIC_KEYS.map((metricKey) =>
      cumulativeRecordSchema.parse({
        periodId,
        metricKey,
        cumulativeValue: CUMULATIVE_VALUES[periodId][metricKey],
        unit: "百万円",
        source: SOURCES[periodId],
      }),
    ),
);

function previousCumulativePeriodId<PId extends RakutenAllPeriodId>(
  periodId: PId,
): PId | null {
  switch (periodId) {
    case "fy2023-q2":
      return "fy2023-q1" as PId;
    case "fy2023-q3":
      return "fy2023-q2" as PId;
    case "fy2023-q4":
      return "fy2023-q3" as PId;
    case "fy2024-q2":
      return "fy2024-q1" as PId;
    case "fy2024-q3":
      return "fy2024-q2" as PId;
    case "fy2024-q4":
      return "fy2024-q3" as PId;
    case "fy2025-q2":
      return "fy2025-q1" as PId;
    case "fy2025-q3":
      return "fy2025-q2" as PId;
    case "fy2025-q4":
      return "fy2025-q3" as PId;
    case "fy2026-q2":
      return "fy2026-q1" as PId;
    case "fy2026-q3":
      return "fy2026-q2" as PId;
    default:
      return null;
  }
}

function labelForRakutenPeriod(periodId: RakutenAllPeriodId): string {
  const match = periodId.match(/fy(\d+)-q([1-4])/);
  const year = match ? match[1] : "2024";
  const q = match ? match[2] : "1";
  return `${year}年12月期Q${q}`;
}

export const rakutenQuarterlyConfig: QuarterlyConfig<RakutenQuarterPeriodId> = {
  periodIds: rakutenQuarterPeriodIds,
  metricKeys: METRIC_KEYS,
  metricLabels: {
    operatingRevenue: "売上収益",
    operatingIncome: "営業利益",
    netIncomeAttributableToOwners: "親会社の所有者に帰属する四半期利益",
  },
  labelFor: labelForRakutenPeriod,
  previousCumulativePeriodId,
  latestNote: "2026年12月期はQ3まで公表済み",
  chart: {
    yearGroups: [
      { label: "2024", suffix: "年12月期", startIndex: 0, endIndex: 4 },
      { label: "2025", suffix: "年12月期", startIndex: 4, endIndex: 8 },
      { label: "2026", suffix: "年12月期", startIndex: 8, endIndex: 11 },
    ],
    rangeLabel: "2024年12月期Q1〜2026年12月期Q3",
    latestNote: "2026年12月期はQ3まで公表済み",
  },
};

export const rakutenQuarterlySeries = getQuarterlySeries(
  rakutenCumulativeRecords,
  rakutenQuarterlyConfig,
);

const rakutenAllPeriodIds = quarterHistoryPeriodIds;

const rakutenAllSources: Record<RakutenAllPeriodId, SourceRef> = {
  ...rakutenHistorySources,
  ...SOURCES,
};

export const rakutenQuarterlyMovingAverageSources = Object.values(rakutenAllSources);

const rakutenAllCumulativeValues: Record<
  RakutenAllPeriodId,
  Record<QuarterlyMetricKey, number>
> = {
  ...rakutenHistoryCumulativeValues,
  ...CUMULATIVE_VALUES,
};

const rakutenAllCumulativeRecords: readonly CumulativeRecord[] = rakutenAllPeriodIds.flatMap(
  (periodId) =>
    METRIC_KEYS.map((metricKey) =>
      cumulativeRecordSchema.parse({
        periodId,
        metricKey,
        cumulativeValue: rakutenAllCumulativeValues[periodId][metricKey],
        unit: "百万円",
        source: rakutenAllSources[periodId],
      }),
    ),
);

const rakutenAllQuarterlyConfig: QuarterlyConfig<RakutenAllPeriodId> = {
  ...rakutenQuarterlyConfig,
  periodIds: rakutenAllPeriodIds,
  labelFor: labelForRakutenPeriod,
  previousCumulativePeriodId,
};

const rakutenHistoryQuarterlySeries = getQuarterlySeries(
  rakutenAllCumulativeRecords,
  rakutenAllQuarterlyConfig,
);

export const rakutenQuarterlyMovingAverageSeries = buildQuarterlyMovingAverageSeries(
  rakutenHistoryQuarterlySeries,
  rakutenQuarterlySeries,
);

export const RAKUTEN_CASH_FLOW_VALUES = {
  "fy2024-q1": { operatingCashFlow: 148_871, investingCashFlow: -185_974, tangibleAssetAcquisitions: 38_684, intangibleAssetAcquisitions: 48_906, capitalExpenditures: 87_590 },
  "fy2024-q2": { operatingCashFlow: 665_677, investingCashFlow: -401_218, tangibleAssetAcquisitions: 59_507, intangibleAssetAcquisitions: 91_091, capitalExpenditures: 150_598 },
  "fy2024-q3": { operatingCashFlow: 819_503, investingCashFlow: -766_953, tangibleAssetAcquisitions: 68_773, intangibleAssetAcquisitions: 128_229, capitalExpenditures: 197_002 },
  "fy2024-q4": { operatingCashFlow: 1_190_882, investingCashFlow: -921_724, tangibleAssetAcquisitions: 83_952, intangibleAssetAcquisitions: 159_285, capitalExpenditures: 243_237 },
  "fy2025-q1": { operatingCashFlow: -737_720, investingCashFlow: -283_210, tangibleAssetAcquisitions: 21_500, intangibleAssetAcquisitions: 33_362, capitalExpenditures: 54_862 },
  "fy2025-q2": { operatingCashFlow: -133_960, investingCashFlow: -454_975, tangibleAssetAcquisitions: 38_282, intangibleAssetAcquisitions: 75_450, capitalExpenditures: 113_732 },
  "fy2025-q3": { operatingCashFlow: -81_241, investingCashFlow: -651_788, tangibleAssetAcquisitions: 51_067, intangibleAssetAcquisitions: 105_973, capitalExpenditures: 157_040 },
  "fy2025-q4": { operatingCashFlow: 424_093, investingCashFlow: -779_809, tangibleAssetAcquisitions: 65_669, intangibleAssetAcquisitions: 140_299, capitalExpenditures: 205_968 },
  "fy2026-q1": { operatingCashFlow: -487_063, investingCashFlow: -223_615, tangibleAssetAcquisitions: 26_923, intangibleAssetAcquisitions: 44_226, capitalExpenditures: 71_149 },
  "fy2026-q2": { operatingCashFlow: -301_671, investingCashFlow: -82_825, tangibleAssetAcquisitions: 59_869, intangibleAssetAcquisitions: 84_895, capitalExpenditures: 144_764 },
  "fy2026-q3": { operatingCashFlow: 224_126, investingCashFlow: -283_973, tangibleAssetAcquisitions: 115_570, intangibleAssetAcquisitions: 118_635, capitalExpenditures: 234_205 },
} as const;

const rakutenAllCashFlowValues: Record<
  RakutenAllPeriodId,
  CumulativeCashFlowValues
> = {
  ...rakutenHistoryCashFlowValues,
  ...RAKUTEN_CASH_FLOW_VALUES,
};

const rakutenFinancialAdjustedCashFlowValues = rakutenAllPeriodIds.reduce<
  Record<RakutenAllPeriodId, CumulativeCashFlowValues>
>((values, periodId) => {
  const cashFlow = rakutenAllCashFlowValues[periodId];
  values[periodId] = {
    ...cashFlow,
    operatingCashFlow:
      cashFlow.operatingCashFlow - rakutenFinancialCashFlowItemsTotal(periodId),
  };
  return values;
}, { ...rakutenAllCashFlowValues });

const rakutenReceivablesFinancialAdjustedCashFlowValues = rakutenAllPeriodIds.reduce<
  Record<RakutenAllPeriodId, CumulativeCashFlowValues>
>((values, periodId) => {
  const cashFlow = rakutenFinancialAdjustedCashFlowValues[periodId];
  values[periodId] = {
    ...cashFlow,
    operatingCashFlow:
      cashFlow.operatingCashFlow - RAKUTEN_CUMULATIVE_OPERATING_RECEIVABLES[periodId],
  };
  return values;
}, { ...rakutenFinancialAdjustedCashFlowValues });

function createRakutenFcfSeries<PId extends RakutenAllPeriodId>(
  periodIds: readonly PId[],
  cashFlowValues: Record<RakutenAllPeriodId, CumulativeCashFlowValues> =
    rakutenAllCashFlowValues,
): FcfSeries<PId> {
  return buildFcfSeries({
    periodIds,
    cashFlowValues,
    sources: rakutenAllSources,
    labelFor: (periodId) => {
      const match = periodId.match(/fy(\d+)-q([1-4])/);
      const year = match ? match[1] : "2024";
      const q = match ? match[2] : "1";
      return `${year}年12月期Q${q}`;
    },
    note: "営業活動によるCF − 設備投資（有形固定資産の取得＋無形資産の取得）",
    chart: rakutenQuarterlyConfig.chart,
    latestNote: "2026年12月期はQ3まで公表済み",
  });
}

export function getRakutenFreeCashFlowSeries(): FcfSeries<RakutenQuarterPeriodId> {
  return createRakutenFcfSeries(rakutenQuarterPeriodIds);
}

export function getRakutenFreeCashFlowMovingAverageSeries(): readonly FcfMovingAveragePoint<RakutenQuarterPeriodId>[] {
  const historyFcf = createRakutenFcfSeries(rakutenAllPeriodIds);
  const displayFcf = getRakutenFreeCashFlowSeries();
  return buildFcfMovingAverageSeries(
    historyFcf.points,
    displayFcf.points,
  );
}

export function getRakutenFinancialAdjustedFreeCashFlowMovingAverageSeries(): readonly FcfMovingAveragePoint<RakutenQuarterPeriodId>[] {
  const historyFcf = createRakutenFcfSeries(
    rakutenAllPeriodIds,
    rakutenFinancialAdjustedCashFlowValues,
  );
  const displayFcf = createRakutenFcfSeries(
    rakutenQuarterPeriodIds,
    rakutenFinancialAdjustedCashFlowValues,
  );
  return buildFcfMovingAverageSeries(historyFcf.points, displayFcf.points);
}

export function getRakutenReceivablesFinancialAdjustedFreeCashFlowMovingAverageSeries(): readonly FcfMovingAveragePoint<RakutenQuarterPeriodId>[] {
  const historyFcf = createRakutenFcfSeries(
    rakutenAllPeriodIds,
    rakutenReceivablesFinancialAdjustedCashFlowValues,
  );
  const displayFcf = createRakutenFcfSeries(
    rakutenQuarterPeriodIds,
    rakutenReceivablesFinancialAdjustedCashFlowValues,
  );
  return buildFcfMovingAverageSeries(historyFcf.points, displayFcf.points);
}
