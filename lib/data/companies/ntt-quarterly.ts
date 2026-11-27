import type { SourceRef } from "@/lib/data/schema";
import {
  cumulativeRecordSchema,
  type CumulativePeriodId,
  type CumulativeRecord,
  type DerivedQuarterValue,
  type QuarterlyMetricKey,
} from "@/lib/data/quarterly";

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
      source: SOURCES[periodId],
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

export type FcfPoint = {
  periodId: CumulativePeriodId;
  label: string;
  fiscalYear: number;
  quarter: 1 | 2 | 3 | 4;
  metricKey: "freeCashFlow";
  value: number;
  operatingCashFlow: number;
  investingCashFlow: number;
  capitalExpenditures: number;
  unit: "百万円";
  note: string;
  derivedFrom: readonly string[];
  sources: readonly SourceRef[];
};

export type FcfSeries = {
  key: "freeCashFlow";
  label: string;
  unit: "百万円";
  points: readonly FcfPoint[];
  sources: readonly SourceRef[];
  note: string;
  cumulativeFcf: readonly number[];
};

export function getFreeCashFlowSeries(): FcfSeries {
  const periodIds = [
    "fy2024-q1", "fy2024-q2", "fy2024-q3", "fy2024-q4",
    "fy2025-q1", "fy2025-q2", "fy2025-q3", "fy2025-q4",
    "fy2026-q1", "fy2026-q2",
  ] as const;

  const cumulativeFcf = periodIds.map((periodId) => {
    const cf = CASH_FLOW_VALUES[periodId];
    return cf.operatingCashFlow - cf.capitalExpenditures;
  });

  const points = periodIds.map((periodId, index) => {
    const [fiscalYearText, quarterText] = periodId.split("-");
    const fiscalYear = Number(fiscalYearText.replace("fy", ""));
    const quarter = Number(quarterText.replace("q", "")) as 1 | 2 | 3 | 4;
    const cf = CASH_FLOW_VALUES[periodId];

    let previousCumulative = 0;
    let prevOperatingCumulative = 0;
    let prevInvestingCumulative = 0;
    let prevCapExCumulative = 0;
    let derivedFrom: readonly string[] = [periodId];
    let sources: readonly SourceRef[] = [SOURCES[periodId]];

    if (quarter > 1) {
      const prevQuarterId = `fy${fiscalYear}-q${quarter - 1}` as keyof typeof CASH_FLOW_VALUES;
      const prevCf = CASH_FLOW_VALUES[prevQuarterId];
      previousCumulative = prevCf.operatingCashFlow - prevCf.capitalExpenditures;
      prevOperatingCumulative = prevCf.operatingCashFlow;
      prevInvestingCumulative = prevCf.investingCashFlow;
      prevCapExCumulative = prevCf.capitalExpenditures;
      derivedFrom = [periodId, prevQuarterId];
      sources = [SOURCES[periodId], SOURCES[prevQuarterId]];
    }

    const value = cumulativeFcf[index] - previousCumulative;
    const operatingCashFlow = cf.operatingCashFlow - prevOperatingCumulative;
    const investingCashFlow = cf.investingCashFlow - prevInvestingCumulative;
    const capitalExpenditures = cf.capitalExpenditures - prevCapExCumulative;

    return {
      periodId,
      label: `${fiscalYear}年度Q${quarter}`,
      fiscalYear,
      quarter,
      metricKey: "freeCashFlow" as const,
      value,
      operatingCashFlow,
      investingCashFlow,
      capitalExpenditures,
      unit: "百万円" as const,
      note: "累計値の差し引きで算出",
      derivedFrom,
      sources,
    };
  });

  const sources = [...new Map(points.flatMap((point) => point.sources).map((source) => [source.url, source])).values()];

  return {
    key: "freeCashFlow" as const,
    label: "フリーキャッシュフロー",
    unit: "百万円" as const,
    points,
    sources,
    note: "営業活動によるCF − 設備投資（有形・無形・投資不動産の取得）",
    cumulativeFcf,
  };
}

export { getQuarterlySeries } from "@/lib/data/quarterly";

import { getQuarterlySeries as buildQuarterlySeries } from "@/lib/data/quarterly";

export const nttQuarterlySeries = buildQuarterlySeries(nttCumulativeRecords);
