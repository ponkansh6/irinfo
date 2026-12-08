import type { SourceRef } from "@/lib/data/schema";
import type { QuarterlyMetricKey } from "@/lib/data/quarterly";

export const nttHistoryPeriodIds = [
  "fy2023-q1",
  "fy2023-q2",
  "fy2023-q3",
  "fy2023-q4",
] as const;

export type NttHistoryPeriodId = (typeof nttHistoryPeriodIds)[number];

const RETRIEVED_AT = "2026-12-08";

function source(
  label: string,
  url: string,
  docType: SourceRef["docType"] = "その他",
): SourceRef {
  return { label, url, retrievedAt: RETRIEVED_AT, docType };
}

export const SOURCES: Record<NttHistoryPeriodId, SourceRef> = {
  "fy2023-q1": source(
    "2023年度 第1四半期報告書",
    "https://group.ntt/jp/ir/library/yuho/2023/pdf/39shihanki_1q.pdf",
  ),
  "fy2023-q2": source(
    "2023年度 第2四半期報告書",
    "https://group.ntt/jp/ir/library/yuho/2023/pdf/39shihanki_2q.pdf",
  ),
  "fy2023-q3": source(
    "2023年度 第3四半期報告書",
    "https://group.ntt/jp/ir/library/yuho/2023/pdf/39shihanki_3q.pdf",
  ),
  "fy2023-q4": source(
    "2023年度 通期決算短信",
    "https://group.ntt/jp/newsrelease/2024/05/10/pdf/240510ab.pdf",
    "決算短信",
  ),
};

export const CUMULATIVE_VALUES: Record<
  NttHistoryPeriodId,
  Record<QuarterlyMetricKey, number>
> = {
  "fy2023-q1": {
    operatingRevenue: 3_111_073,
    operatingIncome: 474_650,
    netIncomeAttributableToOwners: 375_775,
  },
  "fy2023-q2": {
    operatingRevenue: 6_364_570,
    operatingIncome: 950_946,
    netIncomeAttributableToOwners: 670_844,
  },
  "fy2023-q3": {
    operatingRevenue: 9_716_856,
    operatingIncome: 1_486_187,
    netIncomeAttributableToOwners: 1_011_115,
  },
  "fy2023-q4": {
    operatingRevenue: 13_374_569,
    operatingIncome: 1_922_910,
    netIncomeAttributableToOwners: 1_279_521,
  },
};

export const CASH_FLOW_VALUES: Record<
  NttHistoryPeriodId,
  {
    operatingCashFlow: number;
    investingCashFlow: number;
    capitalExpenditures: number;
  }
> = {
  "fy2023-q1": {
    operatingCashFlow: 340_876,
    investingCashFlow: -450_772,
    capitalExpenditures: 537_194,
  },
  "fy2023-q2": {
    operatingCashFlow: 825_910,
    investingCashFlow: -1_076_720,
    capitalExpenditures: 942_181,
  },
  "fy2023-q3": {
    operatingCashFlow: 1_432_555,
    investingCashFlow: -1_628_263,
    capitalExpenditures: 1_445_106,
  },
  "fy2023-q4": {
    operatingCashFlow: 2_374_159,
    investingCashFlow: -1_989_235,
    capitalExpenditures: 2_084_004,
  },
};
