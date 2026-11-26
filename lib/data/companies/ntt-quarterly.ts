import type { SourceRef } from "@/lib/data/schema";
import {
  cumulativeRecordSchema,
  type CumulativePeriodId,
  type CumulativeRecord,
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
    "2025年度 第2四半期（中間期）決算短信〔IFRS〕（連結）",
    "https://group.ntt/jp/ir/library/results/2025/pdf/fy2025q2kessan1104.pdf",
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
    "2026年度 第2四半期 決算短信",
    "https://group.ntt/jp/ir/library/results/2026/pdf/fy2026q2kessan1104.pdf",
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

export { getQuarterlySeries } from "@/lib/data/quarterly";

import { getQuarterlySeries as buildQuarterlySeries } from "@/lib/data/quarterly";

export const nttQuarterlySeries = buildQuarterlySeries(nttCumulativeRecords);
