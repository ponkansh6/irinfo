import { z } from "zod";
import { sourceRefSchema, type SourceRef } from "@/lib/data/schema";

export const quarterlyMetricKeys = [
  "operatingRevenue",
  "operatingIncome",
  "netIncomeAttributableToOwners",
] as const;

export type QuarterlyMetricKey = (typeof quarterlyMetricKeys)[number];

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

function previousCumulativePeriodId(
  periodId: QuarterPeriodId,
): QuarterPeriodId | null {
  switch (periodId) {
    case "fy2024-q2":
      return "fy2024-q1";
    case "fy2024-q3":
      return "fy2024-q2";
    case "fy2024-q4":
      return "fy2024-q3";
    case "fy2025-q2":
      return "fy2025-q1";
    case "fy2025-q3":
      return "fy2025-q2";
    case "fy2025-q4":
      return "fy2025-q3";
    case "fy2026-q2":
      return "fy2026-q1";
    default:
      return null;
  }
}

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
  latestNote: "2026年度はQ2まで公表済み",
  chart: {
    yearGroups: [
      { label: "2024", suffix: "年度", startIndex: 0, endIndex: 4 },
      { label: "2025", suffix: "年度", startIndex: 4, endIndex: 8 },
      { label: "2026", suffix: "年度", startIndex: 8, endIndex: 10 },
    ],
    rangeLabel: "2024年度Q1〜2026年度Q2",
    latestNote: "2026年度はQ2まで公表済み",
  },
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

export function deriveQuarterlyValues<PId extends string = QuarterPeriodId>(
  records: readonly CumulativeRecord[],
  metricKey: QuarterlyMetricKey,
  config: QuarterlyConfig<PId> = defaultNttQuarterlyConfig as unknown as QuarterlyConfig<PId>,
): readonly DerivedQuarterValue<PId>[] {
  return config.periodIds.map((periodId) => {
    const currentId = periodId;
    const current = findRecord(records, currentId, metricKey);
    const previousId = config.previousCumulativePeriodId(periodId);
    const previous = previousId ? findRecord(records, previousId, metricKey) : null;
    const value = current.cumulativeValue - (previous?.cumulativeValue ?? 0);
    if (!Number.isInteger(value)) {
      throw new Error(`単独値が整数ではありません: ${periodId} / ${metricKey}`);
    }

    const label = config.labelFor(periodId);
    const match = periodId.match(/fy(\d+)-q([1-4])/);
    const fiscalYear = match ? Number(match[1]) : 2024;
    const quarter = match ? (Number(match[2]) as 1 | 2 | 3 | 4) : 1;

    const base = {
      periodId,
      label,
      fiscalYear,
      quarter,
      metricKey,
      value,
      unit: "百万円" as const,
      note: DERIVATION_NOTE,
    };

    if (!previous) {
      return {
        ...base,
        quarter: 1 as const,
        derivedFrom: [currentId] as const,
        sources: [current.source] as const,
      } as DerivedQuarterValue<PId>;
    }

    return {
      ...base,
      derivedFrom: [currentId, previousId] as const,
      sources: [current.source, previous.source] as const,
    } as DerivedQuarterValue<PId>;
  });
}

export function getQuarterlySeries<PId extends string = QuarterPeriodId>(
  records: readonly CumulativeRecord[],
  config: QuarterlyConfig<PId> = defaultNttQuarterlyConfig as unknown as QuarterlyConfig<PId>,
): QuarterlySeries<PId>[] {
  return config.metricKeys.map((key) => {
    const points = deriveQuarterlyValues(records, key, config);
    return {
      key,
      label: config.metricLabels[key],
      unit: "百万円",
      points,
      sources: [...new Map(points.flatMap((point) => point.sources).map((source) => [source.url, source])).values()],
      note: DERIVATION_NOTE,
      chart: config.chart,
      latestNote: config.latestNote,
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
  cashFlowValues: Record<
    PId,
    {
      operatingCashFlow: number;
      investingCashFlow: number;
      capitalExpenditures: number;
    }
  >;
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
    const match = periodId.match(/fy(\d+)-q([1-4])/);
    const fiscalYear = match ? Number(match[1]) : 2024;
    const quarter = match ? (Number(match[2]) as 1 | 2 | 3 | 4) : 1;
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
