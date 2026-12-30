import { z } from "zod";
import { sourceRefSchema, type SourceRef } from "@/lib/data/schema";

export const quarterlyMetricKeys = [
  "operatingRevenue",
  "operatingIncome",
  "netIncomeAttributableToOwners",
] as const;

export type QuarterlyMetricKey = (typeof quarterlyMetricKeys)[number];

export const quarterHistoryPeriodIds = [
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
  "fy2026-q3",
] as const;

export const quarterPeriodIds = [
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

export type QuarterPeriodId = (typeof quarterPeriodIds)[number];
export type QuarterHistoryPeriodId = (typeof quarterHistoryPeriodIds)[number];

export type CumulativePeriodId = string;

export const cumulativeRecordSchema = z.object({
  periodId: z.string().min(1),
  metricKey: z.enum(quarterlyMetricKeys),
  cumulativeValue: z.number().int(),
  unit: z.literal("百万円"),
  source: sourceRefSchema,
});

export type CumulativeRecord = z.infer<typeof cumulativeRecordSchema>;

export type YearGroup = {
  label: string;
  suffix: string;
  startIndex: number;
  endIndex: number;
};

export type QuarterlyChartConfig = {
  yearGroups: readonly YearGroup[];
  rangeLabel: string;
  latestNote: string;
};

export type QuarterlyConfig<PId extends string = QuarterPeriodId> = {
  periodIds: readonly PId[];
  metricKeys: readonly QuarterlyMetricKey[];
  metricLabels: Readonly<Record<QuarterlyMetricKey, string>>;
  labelFor: (periodId: PId) => string;
  previousCumulativePeriodId: (periodId: PId) => PId | null;
  latestNote: string;
  chart: QuarterlyChartConfig;
};

export type DerivedQuarterValue<PId extends string = QuarterPeriodId> = {
  periodId: PId;
  label: string;
  fiscalYear: number;
  quarter: 1 | 2 | 3 | 4;
  metricKey: QuarterlyMetricKey;
  value: number;
  unit: "百万円";
  note: string;
} & (
  | {
      quarter: 1;
      derivedFrom: readonly [string];
      sources: readonly [SourceRef];
    }
  | {
      quarter: 2 | 3 | 4;
      derivedFrom: readonly [string, string];
      sources: readonly [SourceRef, SourceRef];
    }
);

export type QuarterlySeries<PId extends string = QuarterPeriodId> = {
  key: QuarterlyMetricKey;
  label: string;
  unit: "百万円";
  points: readonly DerivedQuarterValue<PId>[];
  sources: readonly SourceRef[];
  note: string;
  chart: QuarterlyChartConfig;
  latestNote: string;
};

const defaultMetricLabels: Readonly<Record<QuarterlyMetricKey, string>> = {
  operatingRevenue: "営業収益",
  operatingIncome: "営業利益",
  netIncomeAttributableToOwners: "当社に帰属する四半期利益",
};

const DERIVATION_NOTE = "累計値の差し引きで算出";

function parseQuarterPeriod(periodId: string): {
  fiscalYear: number;
  quarter: 1 | 2 | 3 | 4;
} {
  const match = periodId.match(/^fy(\d+)-q([1-4])$/);
  if (!match) {
    throw new Error(`四半期IDが不正です: ${periodId}`);
  }
  return {
    fiscalYear: Number(match[1]),
    quarter: Number(match[2]) as 1 | 2 | 3 | 4,
  };
}

function quarterOrdinal(periodId: string): number {
  const { fiscalYear, quarter } = parseQuarterPeriod(periodId);
  return fiscalYear * 4 + quarter;
}

export type QuarterlyMovingAveragePoint<PId extends string = QuarterPeriodId> = {
  periodId: PId;
  label: string;
  fiscalYear: number;
  quarter: 1 | 2 | 3 | 4;
  value: number | null;
  unit: "百万円";
  /** 事業範囲などが切り替わる系列で、有効なMAの集計範囲を示す。 */
  scopeLabel?: string;
};

export type QuarterlyMovingAverageSeries<PId extends string = QuarterPeriodId> = {
  key: QuarterlyMetricKey;
  label: string;
  unit: "百万円";
  points: readonly QuarterlyMovingAveragePoint<PId>[];
};

export type QuarterlyChartMovingAverageSeries<PId extends string = string> = {
  key: string;
  label: string;
  unit: "百万円";
  points: readonly QuarterlyMovingAveragePoint<PId>[];
  /** 範囲切替がある場合に、4期MA表示のときだけ図の近くへ出す説明。 */
  scopeNote?: string;
};

/** Minimal shape accepted by the quarterly chart, including series with missing quarters. */
export type QuarterlyChartPoint<PId extends string = string> = {
  periodId: PId;
  label: string;
  fiscalYear: number;
  quarter: 1 | 2 | 3 | 4;
  value: number | null;
  unit: "百万円";
};

export type NonGaapOperatingIncome = {
  label: string;
  note: string;
  points: readonly QuarterlyChartPoint[];
  sources: readonly SourceRef[];
};

export type AnnualPoint = { periodId: string; label: string | null; value: number | null };

export type AnnualReportDetail = {
  label: string;
  url: string;
  retrievedAt: string;
  periods: string;
  tableName?: string;
};

export type AnnualSeries = {
  points: AnnualPoint[];
  note: string;
  reports: [string, string][];
  retrievedAt?: string;
  sourceName?: string;
  reportDetails?: readonly AnnualReportDetail[];
};

export type AnnualPersonnel = AnnualSeries;

export type SegmentOverview = {
  periodId: string;
  periodLabel: string;
  business: string;
  members:
    | { kind: "companies"; items: readonly { name: string; role?: string }[] }
    | { kind: "divisions"; items: readonly { name: string; role?: string }[] }
    | { kind: "unconfirmed"; note: string };
  scopeNote?: string;
  sources: readonly [SourceRef, ...SourceRef[]];
};

export type QuarterlyChartSeries<PId extends string = string> = {
  annual?: AnnualPersonnel;
  segmentOverview?: SegmentOverview;
  key: string;
  label: string;
  unit: "百万円";
  points: readonly QuarterlyChartPoint<PId>[];
  note: string;
  chart: QuarterlyChartConfig;
  latestNote: string;
  sources?: readonly SourceRef[];
};

export type FcfMovingAveragePoint<PId extends string = QuarterPeriodId> = {
  periodId: PId;
  label: string;
  freeCashFlow: number | null;
  operatingCashFlow: number | null;
  capitalExpenditures: number | null;
};

/** 全点欠測の系列は描画・目次の対象にしない（0は有効値）。 */
export function hasValidQuarterlyPoints(series: { points: readonly { value: number | null }[] }): boolean {
  return series.points.some(({ value }) => value !== null && Number.isFinite(value));
}

export type QuarterlyEarningsAdjustmentRecord<PId extends string = string> = {
  periodId: PId;
  cumulativeFinanceNet: number;
  cumulativeIncomeTax: number;
  source: SourceRef;
};

export type CumulativeCashFlowValues = {
  operatingCashFlow: number;
  investingCashFlow: number;
  capitalExpenditures: number;
};

export function movingAverageAtPeriod<PId extends string>(
  valuesByPeriod: ReadonlyMap<string, number>,
  periodId: PId,
): number | null {
  const end = quarterOrdinal(periodId);
  const window = [end - 3, end - 2, end - 1, end];
  const values = window.map((ordinal) => valuesByPeriod.get(periodIdFromOrdinal(ordinal)));
  if (values.some((value) => value === undefined)) return null;
  return (values as number[]).reduce((sum, value) => sum + value, 0) / 4;
}

function periodIdFromOrdinal(ordinal: number): string {
  const fiscalYear = Math.floor((ordinal - 1) / 4);
  const quarter = ordinal - fiscalYear * 4;
  return `fy${fiscalYear}-q${quarter}`;
}

export function buildQuarterlyMovingAverage<HistoryId extends string, DisplayId extends string>(
  history: readonly DerivedQuarterValue<HistoryId>[],
  displayPoints: readonly DerivedQuarterValue<DisplayId>[],
): readonly QuarterlyMovingAveragePoint<DisplayId>[] {
  const valuesByPeriod = new Map(history.map(({ periodId, value }) => [periodId, value]));
  return displayPoints.map(({ periodId, label, fiscalYear, quarter, unit }) => ({
    periodId,
    label,
    fiscalYear,
    quarter,
    value: movingAverageAtPeriod(valuesByPeriod, periodId),
    unit,
  }));
}

export function buildQuarterlyMovingAverageSeries<HistoryId extends string, DisplayId extends string>(
  history: readonly QuarterlySeries<HistoryId>[],
  display: readonly QuarterlySeries<DisplayId>[],
): readonly QuarterlyMovingAverageSeries<DisplayId>[] {
  const historyByKey = new Map(history.map((series) => [series.key, series]));
  return display.map((series) => {
    const historySeries = historyByKey.get(series.key);
    if (!historySeries) {
      throw new Error(`移動平均の履歴系列が不足しています: ${series.key}`);
    }
    return {
      key: series.key,
      label: series.label,
      unit: series.unit,
      points: buildQuarterlyMovingAverage(historySeries.points, series.points),
    };
  });
}

export function buildFcfMovingAverageSeries<
  FcfHistoryId extends string,
  DisplayId extends string,
>(
  fcfHistory: readonly FcfPoint<FcfHistoryId>[],
  fcfDisplay: readonly FcfPoint<DisplayId>[],
): readonly FcfMovingAveragePoint<DisplayId>[] {
  const fcfValues = new Map(fcfHistory.map((point) => [point.periodId, point.value]));
  const operatingCashFlowValues = new Map(
    fcfHistory.map((point) => [point.periodId, point.operatingCashFlow]),
  );
  const capitalExpenditureValues = new Map(
    fcfHistory.map((point) => [point.periodId, point.capitalExpenditures]),
  );

  return fcfDisplay.map(({ periodId, label }) => {
    return {
      periodId,
      label,
      freeCashFlow: movingAverageAtPeriod(fcfValues, periodId),
      operatingCashFlow: movingAverageAtPeriod(operatingCashFlowValues, periodId),
      capitalExpenditures: movingAverageAtPeriod(capitalExpenditureValues, periodId),
    };
  });
}

function previousCumulativePeriodId<PId extends QuarterHistoryPeriodId>(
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
    default:
      return null;
  }
}

export const fy2024To2026Q2Chart: QuarterlyChartConfig = {
  yearGroups: [
    { label: "2024", suffix: "年度", startIndex: 0, endIndex: 4 },
    { label: "2025", suffix: "年度", startIndex: 4, endIndex: 8 },
    { label: "2026", suffix: "年度", startIndex: 8, endIndex: 10 },
  ],
  rangeLabel: "2024年度Q1〜2026年度Q2",
  latestNote: "2026年度はQ2まで公表済み",
};

export const defaultNttQuarterlyConfig: QuarterlyConfig<QuarterPeriodId> = {
  periodIds: quarterPeriodIds,
  metricKeys: quarterlyMetricKeys,
  metricLabels: defaultMetricLabels,
  labelFor: (periodId) => {
    const [fiscalYear, quarterText] = periodId.split("-");
    const quarter = Number(quarterText.replace("q", "")) as 1 | 2 | 3 | 4;
    return `${fiscalYear.replace("fy", "")}年度Q${quarter}`;
  },
  previousCumulativePeriodId,
  latestNote: fy2024To2026Q2Chart.latestNote,
  chart: fy2024To2026Q2Chart,
};

function findRecord(
  records: readonly CumulativeRecord[],
  periodId: string,
  metricKey: QuarterlyMetricKey,
): CumulativeRecord {
  const record = records.find(
    (candidate) =>
      candidate.periodId === periodId && candidate.metricKey === metricKey,
  );
  if (!record) {
    throw new Error(`累計値が不足しています: ${periodId} / ${metricKey}`);
  }
  const parsed = cumulativeRecordSchema.safeParse(record);
  if (!parsed.success) {
    throw new Error(`累計値が不正です: ${periodId} / ${metricKey}`);
  }
  return parsed.data;
}

export function deriveQuarterlyValues(
  records: readonly CumulativeRecord[],
  metricKey: QuarterlyMetricKey,
): readonly DerivedQuarterValue<QuarterPeriodId>[];
export function deriveQuarterlyValues<PId extends string>(
  records: readonly CumulativeRecord[],
  metricKey: QuarterlyMetricKey,
  config: QuarterlyConfig<PId>,
): readonly DerivedQuarterValue<PId>[];
export function deriveQuarterlyValues(
  records: readonly CumulativeRecord[],
  metricKey: QuarterlyMetricKey,
  config?: QuarterlyConfig<any>,
): readonly DerivedQuarterValue<any>[] {
  const quarterlyConfig = config ?? defaultNttQuarterlyConfig;
  return quarterlyConfig.periodIds.map((periodId) => {
    const { fiscalYear, quarter } = parseQuarterPeriod(periodId);
    const currentId = periodId;
    const current = findRecord(records, currentId, metricKey);
    const previousId = quarterlyConfig.previousCumulativePeriodId(periodId);
    const previous = previousId ? findRecord(records, previousId, metricKey) : null;
    const value = current.cumulativeValue - (previous?.cumulativeValue ?? 0);
    if (!Number.isInteger(value)) {
      throw new Error(`単独値が整数ではありません: ${periodId} / ${metricKey}`);
    }

    const label = quarterlyConfig.labelFor(periodId);

    const base = {
      periodId,
      label,
      fiscalYear,
      metricKey,
      value,
      unit: "百万円" as const,
      note: DERIVATION_NOTE,
    };

    if (!previous) {
      if (quarter !== 1) {
        throw new Error(`前四半期の累計値設定が不足しています: ${periodId} / ${metricKey}`);
      }
      return {
        ...base,
        quarter,
        derivedFrom: [currentId] as const,
        sources: [current.source] as const,
      };
    }

    if (quarter === 1) {
      throw new Error(`第1四半期に前四半期の累計値は設定できません: ${periodId} / ${metricKey}`);
    }

    return {
      ...base,
      quarter,
      derivedFrom: [currentId, previousId] as const,
      sources: [current.source, previous.source] as const,
    };
  });
}

export function getQuarterlySeries(
  records: readonly CumulativeRecord[],
): QuarterlySeries<QuarterPeriodId>[];
export function getQuarterlySeries<PId extends string>(
  records: readonly CumulativeRecord[],
  config: QuarterlyConfig<PId>,
): QuarterlySeries<PId>[];
export function getQuarterlySeries(
  records: readonly CumulativeRecord[],
  config?: QuarterlyConfig<any>,
): QuarterlySeries<any>[] {
  const quarterlyConfig = config ?? defaultNttQuarterlyConfig;
  return quarterlyConfig.metricKeys.map((key) => {
    const points = deriveQuarterlyValues(records, key, quarterlyConfig);
    return {
      key,
      label: quarterlyConfig.metricLabels[key],
      unit: "百万円",
      points,
      sources: [...new Map(points.flatMap((point) => point.sources).map((source) => [source.url, source])).values()],
      note: DERIVATION_NOTE,
      chart: quarterlyConfig.chart,
      latestNote: quarterlyConfig.latestNote,
    };
  });
}

export type FcfPoint<PId extends string = QuarterPeriodId> = {
  periodId: PId;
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

export type FcfSeries<PId extends string = QuarterPeriodId> = {
  key: "freeCashFlow";
  label: string;
  unit: "百万円";
  points: readonly FcfPoint<PId>[];
  sources: readonly SourceRef[];
  note: string;
  cumulativeFcf: readonly number[];
  chart: QuarterlyChartConfig;
  latestNote: string;
};

export type FcfConfig<PId extends string = QuarterPeriodId> = {
  periodIds: readonly PId[];
  cashFlowValues: Record<PId, CumulativeCashFlowValues>;
  sources: Record<PId, SourceRef>;
  labelFor: (periodId: PId) => string;
  note: string;
  chart: QuarterlyChartConfig;
  latestNote: string;
};

export function buildFcfSeries<PId extends string = QuarterPeriodId>(
  config: FcfConfig<PId>,
): FcfSeries<PId> {
  const cumulativeFcf = config.periodIds.map((periodId) => {
    const cf = config.cashFlowValues[periodId];
    return cf.operatingCashFlow - cf.capitalExpenditures;
  });

  const points = config.periodIds.map((periodId, index) => {
    const { fiscalYear, quarter } = parseQuarterPeriod(periodId);
    const cf = config.cashFlowValues[periodId];

    let previousCumulative = 0;
    let prevOperatingCumulative = 0;
    let prevInvestingCumulative = 0;
    let prevCapExCumulative = 0;
    let derivedFrom: readonly string[] = [periodId];
    let sources: readonly SourceRef[] = [config.sources[periodId]];

    if (quarter > 1) {
      const prevQuarterId = `fy${fiscalYear}-q${quarter - 1}` as PId;
      const prevCf = config.cashFlowValues[prevQuarterId];
      if (prevCf) {
        previousCumulative = prevCf.operatingCashFlow - prevCf.capitalExpenditures;
        prevOperatingCumulative = prevCf.operatingCashFlow;
        prevInvestingCumulative = prevCf.investingCashFlow;
        prevCapExCumulative = prevCf.capitalExpenditures;
        derivedFrom = [periodId, prevQuarterId];
        sources = [config.sources[periodId], config.sources[prevQuarterId]];
      }
    }

    const value = cumulativeFcf[index] - previousCumulative;
    const operatingCashFlow = cf.operatingCashFlow - prevOperatingCumulative;
    const investingCashFlow = cf.investingCashFlow - prevInvestingCumulative;
    const capitalExpenditures = cf.capitalExpenditures - prevCapExCumulative;

    return {
      periodId,
      label: config.labelFor(periodId),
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

  const sources = [
    ...new Map(
      points.flatMap((point) => point.sources).map((source) => [source.url, source]),
    ).values(),
  ];

  return {
    key: "freeCashFlow" as const,
    label: "フリーキャッシュフロー",
    unit: "百万円" as const,
    points,
    sources,
    note: config.note,
    cumulativeFcf,
    chart: config.chart,
    latestNote: config.latestNote,
  };
}
