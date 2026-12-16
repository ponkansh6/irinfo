import type { SourceRef } from "@/lib/data/schema";
import {
  cumulativeRecordSchema,
  buildFcfSeries,
  buildFcfMovingAverageSeries,
  buildQuarterlyMovingAverageSeries,
  getQuarterlySeries,
  quarterPeriodIds,
  type CumulativeCashFlowValues,
  type CumulativeRecord,
  type FcfMovingAveragePoint,
  type FcfSeries,
  type QuarterlyConfig,
  type QuarterlyMetricKey,
} from "@/lib/data/quarterly";

const RETRIEVED_AT = "2026-12-14";
const BASE_URL =
  "https://www.softbank.jp/corp/set/data/ir/documents/financial_reports/";

const softbankAllPeriodIds = [
  "fy2023-q1",
  "fy2023-q2",
  "fy2023-q3",
  "fy2023-q4",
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
] as const;

type SoftbankAllPeriodId = (typeof softbankAllPeriodIds)[number];
type SoftbankDisplayPeriodId = (typeof quarterPeriodIds)[number];

function source(
  label: string,
  path: string,
  docType: SourceRef["docType"] = "決算短信",
): SourceRef {
  return { label, url: `${BASE_URL}${path}`, retrievedAt: RETRIEVED_AT, docType };
}

const SOURCES: Record<SoftbankAllPeriodId, SourceRef> = {
  "fy2023-q1": source(
    "2024年3月期 第1四半期決算短信〔IFRS〕（連結）",
    "fy2023/pdf/sbkk_financial_report_20230804.pdf",
  ),
  "fy2023-q2": source(
    "2024年3月期 第2四半期（中間期）決算短信〔IFRS〕（連結）",
    "fy2023/pdf/sbkk_financial_report_20231108.pdf",
  ),
  "fy2023-q3": source(
    "2024年3月期 第3四半期決算短信〔IFRS〕（連結）",
    "fy2023/pdf/sbkk_financial_report_20240207.pdf",
  ),
  "fy2023-q4": source(
    "2024年3月期 決算短信〔IFRS〕（連結）",
    "fy2023/pdf/sbkk_financial_report_20240509.pdf",
  ),
  "fy2024-q1": source(
    "2025年3月期 第1四半期決算短信〔IFRS〕（連結）",
    "fy2024/pdf/sbkk_financial_report_20240806.pdf",
  ),
  "fy2024-q2": source(
    "2025年3月期 第2四半期（中間期）決算短信〔IFRS〕（連結）",
    "fy2024/pdf/sbkk_financial_report_20241108.pdf",
  ),
  "fy2024-q3": source(
    "2025年3月期 第3四半期決算短信〔IFRS〕（連結）",
    "fy2024/pdf/sbkk_financial_report_20250210.pdf",
  ),
  "fy2024-q4": source(
    "2025年3月期 決算短信〔IFRS〕（連結）",
    "fy2024/pdf/sbkk_financial_report_20250508.pdf",
  ),
  "fy2025-q1": source(
    "2026年3月期 第1四半期決算短信〔IFRS〕（連結）",
    "fy2025/pdf/sbkk_financial_report_20250805.pdf",
  ),
  "fy2025-q2": source(
    "2026年3月期 第2四半期（中間期）決算短信〔IFRS〕（連結）",
    "fy2025/pdf/sbkk_financial_report_20251105.pdf",
  ),
  "fy2025-q3": source(
    "2026年3月期 第3四半期決算短信〔IFRS〕（連結）",
    "fy2025/pdf/sbkk_financial_report_20260209.pdf",
  ),
  "fy2025-q4": source(
    "2026年3月期 決算短信〔IFRS〕（連結）",
    "fy2025/pdf/sbkk_financial_report_20260511.pdf",
  ),
  "fy2026-q1": source(
    "2027年3月期 第1四半期決算短信〔IFRS〕（連結）",
    "fy2026/pdf/sbkk_financial_report_20260804.pdf",
  ),
  "fy2026-q2": source(
    "2027年3月期 第2四半期（中間期）決算短信〔IFRS〕（連結）",
    "fy2026/pdf/sbkk_financial_report_20261109.pdf",
  ),
};

const CUMULATIVE_VALUES: Record<
  SoftbankAllPeriodId,
  Record<QuarterlyMetricKey, number>
> = {
  "fy2023-q1": { operatingRevenue: 1_429_666, operatingIncome: 246_319, netIncomeAttributableToOwners: 146_719 },
  "fy2023-q2": { operatingRevenue: 2_933_758, operatingIncome: 514_388, netIncomeAttributableToOwners: 302_141 },
  "fy2023-q3": { operatingRevenue: 4_511_564, operatingIncome: 731_933, netIncomeAttributableToOwners: 406_682 },
  "fy2023-q4": { operatingRevenue: 6_084_002, operatingIncome: 876_068, netIncomeAttributableToOwners: 489_074 },
  "fy2024-q1": { operatingRevenue: 1_535_722, operatingIncome: 303_927, netIncomeAttributableToOwners: 162_510 },
  "fy2024-q2": { operatingRevenue: 3_152_079, operatingIncome: 585_889, netIncomeAttributableToOwners: 323_857 },
  "fy2024-q3": { operatingRevenue: 4_811_463, operatingIncome: 821_861, netIncomeAttributableToOwners: 436_610 },
  "fy2024-q4": { operatingRevenue: 6_544_349, operatingIncome: 989_016, netIncomeAttributableToOwners: 526_133 },
  "fy2025-q1": { operatingRevenue: 1_658_615, operatingIncome: 290_734, netIncomeAttributableToOwners: 145_310 },
  "fy2025-q2": { operatingRevenue: 3_400_835, operatingIncome: 628_894, netIncomeAttributableToOwners: 348_755 },
  "fy2025-q3": { operatingRevenue: 5_195_399, operatingIncome: 884_144, netIncomeAttributableToOwners: 485_523 },
  "fy2025-q4": { operatingRevenue: 7_038_680, operatingIncome: 1_042_576, netIncomeAttributableToOwners: 550_759 },
  "fy2026-q1": { operatingRevenue: 1_814_722, operatingIncome: 302_298, netIncomeAttributableToOwners: 150_070 },
  "fy2026-q2": { operatingRevenue: 3_798_747, operatingIncome: 642_134, netIncomeAttributableToOwners: 364_547 },
};

const METRIC_KEYS: readonly QuarterlyMetricKey[] = [
  "operatingRevenue",
  "operatingIncome",
  "netIncomeAttributableToOwners",
];

export const softbankCumulativeRecords: readonly CumulativeRecord[] =
  softbankAllPeriodIds.flatMap((periodId) =>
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

function labelFor(periodId: string): string {
  const match = periodId.match(/fy(\d+)-q([1-4])/);
  const fiscalYear = match ? Number(match[1]) : 2024;
  const quarter = match ? match[2] : "1";
  return `${fiscalYear + 1}年3月期Q${quarter}`;
}

function previousCumulativePeriodId<PId extends SoftbankAllPeriodId>(
  periodId: PId,
): PId | null {
  const [fiscalYear, quarterText] = periodId.split("-");
  const quarter = Number(quarterText.replace("q", ""));
  return quarter === 1 ? null : (`${fiscalYear}-q${quarter - 1}` as PId);
}

const softbankChart = {
  yearGroups: [
    { label: "2025", suffix: "年3月期", startIndex: 0, endIndex: 4 },
    { label: "2026", suffix: "年3月期", startIndex: 4, endIndex: 8 },
    { label: "2027", suffix: "年3月期", startIndex: 8, endIndex: 10 },
  ],
  rangeLabel: "2025年3月期Q1〜2027年3月期Q2",
  latestNote: "2027年3月期はQ2まで公表済み",
} as const;

export const softbankQuarterlyConfig: QuarterlyConfig<SoftbankDisplayPeriodId> = {
  periodIds: quarterPeriodIds,
  metricKeys: METRIC_KEYS,
  metricLabels: {
    operatingRevenue: "売上高",
    operatingIncome: "営業利益",
    netIncomeAttributableToOwners: "親会社の所有者に帰属する四半期利益",
  },
  labelFor,
  previousCumulativePeriodId,
  latestNote: "2027年3月期はQ2まで公表済み",
  chart: softbankChart,
};

export const softbankQuarterlySeries = getQuarterlySeries(
  softbankCumulativeRecords,
  softbankQuarterlyConfig,
);

const softbankAllQuarterlyConfig: QuarterlyConfig<SoftbankAllPeriodId> = {
  ...softbankQuarterlyConfig,
  periodIds: softbankAllPeriodIds,
  labelFor,
  previousCumulativePeriodId,
};

const softbankHistoryQuarterlySeries = getQuarterlySeries(
  softbankCumulativeRecords,
  softbankAllQuarterlyConfig,
);

export const softbankQuarterlyMovingAverageSeries =
  buildQuarterlyMovingAverageSeries(
    softbankHistoryQuarterlySeries,
    softbankQuarterlySeries,
  );

export const softbankQuarterlyMovingAverageSources: readonly SourceRef[] = [
  SOURCES["fy2023-q1"],
  SOURCES["fy2023-q2"],
  SOURCES["fy2023-q3"],
  SOURCES["fy2023-q4"],
];

const CASH_FLOW_VALUES: Record<SoftbankAllPeriodId, CumulativeCashFlowValues> = {
  "fy2023-q1": { operatingCashFlow: 172_142, investingCashFlow: -255_182, capitalExpenditures: 167_641 },
  "fy2023-q2": { operatingCashFlow: 586_981, investingCashFlow: -502_179, capitalExpenditures: 317_646 },
  "fy2023-q3": { operatingCashFlow: 989_387, investingCashFlow: -695_788, capitalExpenditures: 452_544 },
  "fy2023-q4": { operatingCashFlow: 1_239_689, investingCashFlow: -927_607, capitalExpenditures: 554_074 },
  "fy2024-q1": { operatingCashFlow: 264_348, investingCashFlow: -318_689, capitalExpenditures: 187_431 },
  "fy2024-q2": { operatingCashFlow: 708_953, investingCashFlow: -502_558, capitalExpenditures: 348_924 },
  "fy2024-q3": { operatingCashFlow: 1_212_552, investingCashFlow: -706_480, capitalExpenditures: 478_323 },
  "fy2024-q4": { operatingCashFlow: 1_367_871, investingCashFlow: -995_183, capitalExpenditures: 746_657 },
  "fy2025-q1": { operatingCashFlow: 197_120, investingCashFlow: -344_674, capitalExpenditures: 145_028 },
  "fy2025-q2": { operatingCashFlow: 574_540, investingCashFlow: -600_463, capitalExpenditures: 304_190 },
  "fy2025-q3": { operatingCashFlow: 1_093_563, investingCashFlow: -969_782, capitalExpenditures: 442_079 },
  "fy2025-q4": { operatingCashFlow: 1_393_760, investingCashFlow: -1_270_806, capitalExpenditures: 570_465 },
  "fy2026-q1": { operatingCashFlow: 100_422, investingCashFlow: -377_953, capitalExpenditures: 164_356 },
  "fy2026-q2": { operatingCashFlow: 601_057, investingCashFlow: -543_708, capitalExpenditures: 293_771 },
};

function createSoftbankFcfSeries<PId extends SoftbankAllPeriodId>(
  periodIds: readonly PId[],
): FcfSeries<PId> {
  // 会社公表FCF（営業CF+投資CF）とは定義が異なる。
  return buildFcfSeries({
    periodIds,
    cashFlowValues: CASH_FLOW_VALUES,
    sources: SOURCES,
    labelFor,
    note: "営業活動によるCF − 設備投資（有形固定資産及び無形資産の取得）",
    chart: softbankChart,
    latestNote: "2027年3月期はQ2まで公表済み",
  });
}

export function getSoftbankFreeCashFlowSeries(): FcfSeries<SoftbankDisplayPeriodId> {
  return createSoftbankFcfSeries(quarterPeriodIds);
}

export function getSoftbankFreeCashFlowMovingAverageSeries(): readonly FcfMovingAveragePoint<SoftbankDisplayPeriodId>[] {
  const historyFcf = createSoftbankFcfSeries(softbankAllPeriodIds);
  const displayFcf = getSoftbankFreeCashFlowSeries();
  return buildFcfMovingAverageSeries(historyFcf.points, displayFcf.points);
}

export function softbankComparisonHistory() {
  const history = softbankHistoryQuarterlySeries;
  const cash = createSoftbankFcfSeries(softbankAllPeriodIds).points;
  return {
    metrics: buildQuarterlyMovingAverageSeries(history, history),
    cash: buildFcfMovingAverageSeries(cash, cash),
  };
}
