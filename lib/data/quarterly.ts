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

export type CumulativePeriodId = QuarterPeriodId;

export const cumulativeRecordSchema = z.object({
  periodId: z.string().min(1),
  metricKey: z.enum(quarterlyMetricKeys),
  cumulativeValue: z.number().int(),
  unit: z.literal("百万円"),
  source: sourceRefSchema,
});

export type CumulativeRecord = z.infer<typeof cumulativeRecordSchema>;

type QuarterValueBase = {
  periodId: QuarterPeriodId;
  label: string;
  fiscalYear: number;
  quarter: 1 | 2 | 3 | 4;
  metricKey: QuarterlyMetricKey;
  value: number;
  unit: "百万円";
  note: string;
};

export type DerivedQuarterValue = QuarterValueBase &
  (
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

export type QuarterlySeries = {
  key: QuarterlyMetricKey;
  label: string;
  unit: "百万円";
  points: readonly DerivedQuarterValue[];
  sources: readonly SourceRef[];
  note: string;
};

const metricLabels: Readonly<Record<QuarterlyMetricKey, string>> = {
  operatingRevenue: "営業収益",
  operatingIncome: "営業利益",
  netIncomeAttributableToOwners: "当社に帰属する四半期利益",
};

const DERIVATION_NOTE = "累計値の差し引きで算出";

function cumulativePeriodId(periodId: QuarterPeriodId): CumulativePeriodId {
  return periodId;
}

function previousCumulativePeriodId(
  periodId: QuarterPeriodId,
): CumulativePeriodId | null {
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

function findRecord(
  records: readonly CumulativeRecord[],
  periodId: CumulativePeriodId,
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
): readonly DerivedQuarterValue[] {
  return quarterPeriodIds.map((periodId) => {
    const currentId = cumulativePeriodId(periodId);
    const current = findRecord(records, currentId, metricKey);
    const previousId = previousCumulativePeriodId(periodId);
    const previous = previousId ? findRecord(records, previousId, metricKey) : null;
    const value = current.cumulativeValue - (previous?.cumulativeValue ?? 0);
    if (!Number.isInteger(value)) {
      throw new Error(`単独値が整数ではありません: ${periodId} / ${metricKey}`);
    }

    const [fiscalYear, quarterText] = periodId.split("-");
    const quarter = Number(quarterText.replace("q", "")) as 1 | 2 | 3 | 4;
    const base = {
      periodId,
      label: `${fiscalYear.replace("fy", "")}年度Q${quarter}`,
      fiscalYear: Number(fiscalYear.replace("fy", "")),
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
      };
    }

    return {
      ...base,
      derivedFrom: [currentId, previousId] as const,
      sources: [current.source, previous.source] as const,
    } as DerivedQuarterValue;
  });
}

export function getQuarterlySeries(
  records: readonly CumulativeRecord[],
): QuarterlySeries[] {
  return quarterlyMetricKeys.map((key) => {
    const points = deriveQuarterlyValues(records, key);
    return {
      key,
      label: metricLabels[key],
      unit: "百万円",
      points,
      sources: [...new Map(points.flatMap((point) => point.sources).map((source) => [source.url, source])).values()],
      note: DERIVATION_NOTE,
    };
  });
}
