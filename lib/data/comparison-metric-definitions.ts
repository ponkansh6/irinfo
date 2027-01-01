import {
  annualMetricKeys,
  annualMetricLabels,
  annualMetricShortLabels,
  type AnnualMetricKey,
} from "./annual-metrics";

export const ratioKeys = ["roic", "netProfitMargin", "netDebtToEbitda"] as const;
export type RatioKey = (typeof ratioKeys)[number];
export type AnnualComparisonKey = AnnualMetricKey | RatioKey;

export const annualComparisonKeys: readonly AnnualComparisonKey[] = [
  ...annualMetricKeys,
  ...ratioKeys,
];

export const ratioLabels: Record<RatioKey, string> = {
  roic: "ROIC（概算）",
  netProfitMargin: "純利益率",
  netDebtToEbitda: "ネットデット/EBITDA",
};

export const ratioShortLabels: Record<RatioKey, string> = {
  roic: "ROIC",
  netProfitMargin: "純利益率",
  netDebtToEbitda: "純負債/EBITDA",
};

export const annualComparisonLabels: Record<AnnualComparisonKey, string> = {
  ...annualMetricLabels,
  ...ratioLabels,
};

export const annualComparisonShortLabels: Record<AnnualComparisonKey, string> = {
  ...annualMetricShortLabels,
  ...ratioShortLabels,
};

export const comparisonUnits: Record<AnnualComparisonKey, string> = {
  operatingRevenue: "百万円",
  operatingIncome: "百万円",
  netIncomeAttributableToOwners: "百万円",
  operatingExpenses: "百万円",
  capitalExpenditures: "百万円",
  personnel: "百万円",
  roic: "%",
  netProfitMargin: "%",
  netDebtToEbitda: "倍",
};

export function isRatioKey(key: string): key is RatioKey {
  return (ratioKeys as readonly string[]).includes(key);
}

export const adjustedRoicBasis = "調整後営業利益ベース";
const ratioFormat = new Intl.NumberFormat("ja-JP", { maximumFractionDigits: 2 });

/** Formats an actual (non-index) comparison value with its unit. */
export function formatComparisonValue(
  key: string,
  value: number | null | undefined,
): string {
  if (value == null || !Number.isFinite(value)) return "データなし";
  if (isRatioKey(key)) {
    return ratioFormat.format(value) + comparisonUnits[key];
  }
  return value.toLocaleString("ja-JP");
}

/** Formats an axis tick for an actual comparison value (unit shown separately). */
export function formatComparisonTick(key: string, value: number): string {
  if (isRatioKey(key)) {
    return ratioFormat.format(value);
  }
  return (+value.toFixed(2)).toLocaleString("ja-JP");
}
