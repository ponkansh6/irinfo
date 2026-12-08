import type { SourceRef } from "@/lib/data/schema";
import type { QuarterlyMetricKey } from "@/lib/data/quarterly";
import { KESSAN_BASE_URL } from "./rakuten";

const RETRIEVED_AT = "2026-12-08";

export const rakutenHistoryPeriodIds = [
  "fy2023-q1",
  "fy2023-q2",
  "fy2023-q3",
  "fy2023-q4",
] as const;

export type RakutenHistoryPeriodId = (typeof rakutenHistoryPeriodIds)[number];

function source(code: string, label: string): SourceRef {
  return {
    label,
    url: `${KESSAN_BASE_URL}${code}tanshin_J.pdf`,
    retrievedAt: RETRIEVED_AT,
    docType: "決算短信",
  };
}

export const SOURCES: Record<RakutenHistoryPeriodId, SourceRef> = {
  "fy2023-q1": source("23Q1", "2023年12月期 第1四半期決算短信"),
  "fy2023-q2": source("23Q2", "2023年12月期 第2四半期決算短信"),
  "fy2023-q3": source("23Q3", "2023年12月期 第3四半期決算短信"),
  "fy2023-q4": source("23Q4", "2023年12月期 通期決算短信"),
};

export const CUMULATIVE_VALUES: Record<
  RakutenHistoryPeriodId,
  Record<QuarterlyMetricKey, number>
> = {
  "fy2023-q1": {
    operatingRevenue: 475_635,
    operatingIncome: -76_194,
    netIncomeAttributableToOwners: -82_567,
  },
  "fy2023-q2": {
    operatingRevenue: 972_800,
    operatingIncome: -125_087,
    netIncomeAttributableToOwners: -139_985,
  },
  "fy2023-q3": {
    operatingRevenue: 1_491_239,
    operatingIncome: -179_578,
    netIncomeAttributableToOwners: -208_447,
  },
  "fy2023-q4": {
    operatingRevenue: 2_071_315,
    operatingIncome: -212_857,
    netIncomeAttributableToOwners: -339_473,
  },
};

export const CASH_FLOW_VALUES: Record<
  RakutenHistoryPeriodId,
  {
    operatingCashFlow: number;
    investingCashFlow: number;
    capitalExpenditures: number;
  }
> = {
  "fy2023-q1": {
    operatingCashFlow: -122_561,
    investingCashFlow: -109_862,
    capitalExpenditures: 101_191,
  },
  "fy2023-q2": {
    operatingCashFlow: 239_777,
    investingCashFlow: -203_539,
    capitalExpenditures: 197_292,
  },
  "fy2023-q3": {
    operatingCashFlow: 161_663,
    investingCashFlow: -348_537,
    capitalExpenditures: 266_376,
  },
  "fy2023-q4": {
    operatingCashFlow: 724_192,
    investingCashFlow: -597_416,
    capitalExpenditures: 351_157,
  },
};
