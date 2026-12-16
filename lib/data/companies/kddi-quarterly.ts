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

const RETRIEVED_AT = "2026-12-13";
const BASE_URL =
  "https://www.kddi.com/content/dam/kddi-com/extlib/files/corporate/ir/library/presentation/";

// 2026年3月31日にビッグローブ等の架空循環取引に伴う過年度訂正が公表され、
// 訂正対象期は訂正版短信・訂正報告書およびその比較情報を採用した。
// 2026年3月期第3四半期短信は訂正公表と同日（2026年3月31日）開示で訂正後の基準である。

const kddiAllPeriodIds = [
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

type KddiAllPeriodId = (typeof kddiAllPeriodIds)[number];
type KddiDisplayPeriodId = (typeof quarterPeriodIds)[number];

function source(
  label: string,
  path: string,
  docType: SourceRef["docType"] = "決算短信",
): SourceRef {
  return { label, url: `${BASE_URL}${path}`, retrievedAt: RETRIEVED_AT, docType };
}

const SOURCES: Record<KddiAllPeriodId, SourceRef> = {
  "fy2023-q1": source(
    "2025年3月期 第1四半期決算短信〔IFRS〕（連結）（訂正版・前年同期比較情報）",
    "2025/pdf/kddi_2025_1qc_r_yD80Ww.pdf",
  ),
  "fy2023-q2": {
    label: "第41期半期報告書の訂正報告書（前中間連結会計期間）",
    url: "https://www.kddi.com/extlib/files/corporate/ir/library/yuka_shoken/pdf/yuho_2025_i_r_rW4LVy.pdf",
    retrievedAt: RETRIEVED_AT,
    docType: "その他",
  },
  "fy2023-q3": source(
    "2025年3月期 第3四半期決算短信〔IFRS〕（連結）（訂正版・前年同期比較情報）",
    "2025/pdf/kddi_2025_3qc_r_mXws2C.pdf",
  ),
  "fy2023-q4": source(
    "2025年3月期 決算短信〔IFRS〕（連結）（訂正版・前年同期比較情報）",
    "2025/pdf/kddi_2025_4qc_r_RILYRq.pdf",
  ),
  "fy2024-q1": source(
    "2025年3月期 第1四半期決算短信〔IFRS〕（連結）（訂正版）",
    "2025/pdf/kddi_2025_1qc_r_yD80Ww.pdf",
  ),
  "fy2024-q2": source(
    "2026年3月期 第2四半期決算短信〔IFRS〕（連結）（訂正版・前年同期比較情報）",
    "2026/pdf/kddi_2026_2qc_r_ZKqaIm.pdf",
  ),
  "fy2024-q3": source(
    "2025年3月期 第3四半期決算短信〔IFRS〕（連結）（訂正版）",
    "2025/pdf/kddi_2025_3qc_r_mXws2C.pdf",
  ),
  "fy2024-q4": source(
    "2025年3月期 決算短信〔IFRS〕（連結）（訂正版）",
    "2025/pdf/kddi_2025_4qc_r_RILYRq.pdf",
  ),
  "fy2025-q1": source(
    "2026年3月期 第1四半期決算短信〔IFRS〕（連結）（訂正版）",
    "2026/pdf/kddi_2026_1qc_r_nM1vNE.pdf",
  ),
  "fy2025-q2": source(
    "2026年3月期 第2四半期決算短信〔IFRS〕（連結）（訂正版）",
    "2026/pdf/kddi_2026_2qc_r_ZKqaIm.pdf",
  ),
  "fy2025-q3": source(
    "2026年3月期 第3四半期決算短信〔IFRS〕（連結）",
    "2026/pdf/kddi_2026_3qc_tswo7u.pdf",
  ),
  "fy2025-q4": source(
    "2026年3月期 決算短信〔IFRS〕（連結）",
    "2026/pdf/kddi_2026_4qc_PsXBu3.pdf",
  ),
  "fy2026-q1": source(
    "2027年3月期 第1四半期決算短信〔IFRS〕（連結）",
    "2027/pdf/kddi_2027_1qc_fRT19b.pdf",
  ),
  "fy2026-q2": source(
    "2027年3月期 第2四半期（中間期）決算短信〔IFRS〕（連結）",
    "2027/pdf/kddi_2027_2qc_QMvjv1.pdf",
  ),
};

const CUMULATIVE_VALUES: Record<
  KddiAllPeriodId,
  Record<QuarterlyMetricKey, number>
> = {
  "fy2023-q1": { operatingRevenue: 1_316_109, operatingIncome: 264_946, netIncomeAttributableToOwners: 175_185 },
  "fy2023-q2": { operatingRevenue: 2_741_275, operatingIncome: 557_205, netIncomeAttributableToOwners: 365_498 },
  "fy2023-q3": { operatingRevenue: 4_219_979, operatingIncome: 842_540, netIncomeAttributableToOwners: 540_203 },
  "fy2023-q4": { operatingRevenue: 5_699_724, operatingIncome: 912_031, netIncomeAttributableToOwners: 600_281 },
  "fy2024-q1": { operatingRevenue: 1_373_856, operatingIncome: 272_305, netIncomeAttributableToOwners: 172_069 },
  "fy2024-q2": { operatingRevenue: 2_821_320, operatingIncome: 562_193, netIncomeAttributableToOwners: 339_894 },
  "fy2024-q3": { operatingRevenue: 4_308_539, operatingIncome: 847_697, netIncomeAttributableToOwners: 519_004 },
  "fy2024-q4": { operatingRevenue: 5_835_525, operatingIncome: 1_087_468, netIncomeAttributableToOwners: 655_416 },
  "fy2025-q1": { operatingRevenue: 1_415_734, operatingIncome: 259_473, netIncomeAttributableToOwners: 160_069 },
  "fy2025-q2": { operatingRevenue: 2_916_005, operatingIncome: 555_004, netIncomeAttributableToOwners: 359_882 },
  "fy2025-q3": { operatingRevenue: 4_471_796, operatingIncome: 856_693, netIncomeAttributableToOwners: 545_541 },
  "fy2025-q4": { operatingRevenue: 6_071_915, operatingIncome: 1_099_125, netIncomeAttributableToOwners: 707_112 },
  "fy2026-q1": { operatingRevenue: 1_487_316, operatingIncome: 314_248, netIncomeAttributableToOwners: 195_465 },
  "fy2026-q2": { operatingRevenue: 3_052_811, operatingIncome: 559_291, netIncomeAttributableToOwners: 363_274 },
};

const METRIC_KEYS: readonly QuarterlyMetricKey[] = [
  "operatingRevenue",
  "operatingIncome",
  "netIncomeAttributableToOwners",
];

export const kddiCumulativeRecords: readonly CumulativeRecord[] =
  kddiAllPeriodIds.flatMap((periodId) =>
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

function previousCumulativePeriodId<PId extends KddiAllPeriodId>(
  periodId: PId,
): PId | null {
  const [fiscalYear, quarterText] = periodId.split("-");
  const quarter = Number(quarterText.replace("q", ""));
  return quarter === 1 ? null : (`${fiscalYear}-q${quarter - 1}` as PId);
}

const kddiChart = {
  yearGroups: [
    { label: "2025", suffix: "年3月期", startIndex: 0, endIndex: 4 },
    { label: "2026", suffix: "年3月期", startIndex: 4, endIndex: 8 },
    { label: "2027", suffix: "年3月期", startIndex: 8, endIndex: 10 },
  ],
  rangeLabel: "2025年3月期Q1〜2027年3月期Q2",
  latestNote: "2027年3月期はQ2まで公表済み",
} as const;

export const kddiQuarterlyConfig: QuarterlyConfig<KddiDisplayPeriodId> = {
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
  chart: kddiChart,
};

export const kddiQuarterlySeries = getQuarterlySeries(
  kddiCumulativeRecords,
  kddiQuarterlyConfig,
);

const kddiAllQuarterlyConfig: QuarterlyConfig<KddiAllPeriodId> = {
  ...kddiQuarterlyConfig,
  periodIds: kddiAllPeriodIds,
  labelFor,
  previousCumulativePeriodId,
};

const kddiHistoryQuarterlySeries = getQuarterlySeries(
  kddiCumulativeRecords,
  kddiAllQuarterlyConfig,
);

export const kddiQuarterlyMovingAverageSeries =
  buildQuarterlyMovingAverageSeries(
    kddiHistoryQuarterlySeries,
    kddiQuarterlySeries,
  );

export const kddiQuarterlyMovingAverageSources: readonly SourceRef[] = [
  SOURCES["fy2023-q1"],
  SOURCES["fy2023-q2"],
  SOURCES["fy2023-q3"],
  SOURCES["fy2023-q4"],
];

// 設備投資の内訳（有形固定資産取得支出 / 無形資産取得支出、正値の累計）:
// fy2023: 82980/57889, 304754/100888, 412286/160274, 523940/225590。
// fy2024: 98655/53531, 187458/107429, 282376/183488, 400947/281984。
// fy2025: 88255/66291, 153795/120591, 272223/185989, 404828/274178。
// fy2026: 82997/72913, 145708/117300。投資不動産の取得支出の開示行はない。
const CASH_FLOW_VALUES: Record<KddiAllPeriodId, CumulativeCashFlowValues> = {
  "fy2023-q1": { operatingCashFlow: 185_706, investingCashFlow: -133_858, capitalExpenditures: 140_869 },
  "fy2023-q2": { operatingCashFlow: 706_657, investingCashFlow: -475_897, capitalExpenditures: 405_642 },
  "fy2023-q3": { operatingCashFlow: 1_064_629, investingCashFlow: -681_708, capitalExpenditures: 572_560 },
  "fy2023-q4": { operatingCashFlow: 1_706_498, investingCashFlow: -832_433, capitalExpenditures: 749_530 },
  "fy2024-q1": { operatingCashFlow: 773_020, investingCashFlow: -591_052, capitalExpenditures: 152_186 },
  "fy2024-q2": { operatingCashFlow: 892_073, investingCashFlow: -715_007, capitalExpenditures: 294_887 },
  "fy2024-q3": { operatingCashFlow: 718_436, investingCashFlow: -1_016_857, capitalExpenditures: 465_864 },
  "fy2024-q4": { operatingCashFlow: 1_249_042, investingCashFlow: -1_180_103, capitalExpenditures: 682_931 },
  "fy2025-q1": { operatingCashFlow: 331_099, investingCashFlow: -241_588, capitalExpenditures: 154_546 },
  "fy2025-q2": { operatingCashFlow: 822_657, investingCashFlow: -481_267, capitalExpenditures: 274_386 },
  "fy2025-q3": { operatingCashFlow: 917_240, investingCashFlow: -791_800, capitalExpenditures: 458_212 },
  "fy2025-q4": { operatingCashFlow: 1_788_853, investingCashFlow: -1_080_455, capitalExpenditures: 679_006 },
  "fy2026-q1": { operatingCashFlow: -113_535, investingCashFlow: -144_380, capitalExpenditures: 155_910 },
  "fy2026-q2": { operatingCashFlow: 428_203, investingCashFlow: -336_103, capitalExpenditures: 263_008 },
};

function createKddiFcfSeries<PId extends KddiAllPeriodId>(
  periodIds: readonly PId[],
): FcfSeries<PId> {
  // 会社公表FCF（営業CF+投資CF）とは定義が異なる。
  return buildFcfSeries({
    periodIds,
    cashFlowValues: CASH_FLOW_VALUES,
    sources: SOURCES,
    labelFor,
    note: "営業活動によるCF − 設備投資（有形固定資産・無形資産の取得）",
    chart: kddiChart,
    latestNote: "2027年3月期はQ2まで公表済み",
  });
}

export function getKddiFreeCashFlowSeries(): FcfSeries<KddiDisplayPeriodId> {
  return createKddiFcfSeries(quarterPeriodIds);
}

export function getKddiFreeCashFlowMovingAverageSeries(): readonly FcfMovingAveragePoint<KddiDisplayPeriodId>[] {
  const historyFcf = createKddiFcfSeries(kddiAllPeriodIds);
  const displayFcf = getKddiFreeCashFlowSeries();
  return buildFcfMovingAverageSeries(historyFcf.points, displayFcf.points);
}

export function kddiComparisonHistory() {
  const history = kddiHistoryQuarterlySeries;
  const cash = createKddiFcfSeries(kddiAllPeriodIds).points;
  return {
    metrics: buildQuarterlyMovingAverageSeries(history, history),
    cash: buildFcfMovingAverageSeries(cash, cash),
  };
}
