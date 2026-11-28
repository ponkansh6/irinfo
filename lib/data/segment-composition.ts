import { z } from "zod";
import { sourceRefSchema, type SourceRef } from "@/lib/data/schema";

export const segmentKeys = ["ict", "global", "regional", "other"] as const;
export type SegmentKey = (typeof segmentKeys)[number];

export const segmentEntrySchema = z.object({
  key: z.enum(segmentKeys),
  label: z.string().min(1),
  revenue: z.number().int().nonnegative(),
  operatingIncome: z.number().int(),
});

const segmentPeriodIdSchema = z.enum(["fy2025-q2", "fy2026-q2"]);

export const segmentCompositionPeriodSchema = z
  .object({
    periodId: segmentPeriodIdSchema,
    periodLabel: z.string().min(1),
    segments: z.array(segmentEntrySchema).length(segmentKeys.length),
    totals: z.object({
      revenue: z.number().int().nonnegative(),
      segmentProfit: z.number().int(),
      elimination: z.number().int(),
      operatingIncome: z.number().int(),
    }),
    source: sourceRefSchema,
    note: z.string().min(1),
  })
  .superRefine((period, ctx) => {
    const keys = period.segments.map((segment) => segment.key);
    if (keys.some((key, index) => key !== segmentKeys[index])) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Segments must match the fixed order: ict, global, regional, other",
        path: ["segments"],
      });
    }

    const revenue = period.segments.reduce((sum, segment) => sum + segment.revenue, 0);
    if (revenue !== period.totals.revenue) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `Sum of external customer revenues (${revenue}) must equal total revenue (${period.totals.revenue})`,
        path: ["totals", "revenue"],
      });
    }

    const segmentProfit = period.segments.reduce((sum, segment) => sum + segment.operatingIncome, 0);
    if (segmentProfit !== period.totals.segmentProfit) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `Sum of segment operating incomes (${segmentProfit}) must equal segment profit total (${period.totals.segmentProfit})`,
        path: ["totals", "segmentProfit"],
      });
    }

    if (period.totals.segmentProfit + period.totals.elimination !== period.totals.operatingIncome) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "segmentProfit + elimination must equal operatingIncome",
        path: ["totals", "operatingIncome"],
      });
    }
  });

export const segmentCompositionSchema = z
  .object({
    unit: z.literal("百万円"),
    periods: z.tuple([segmentCompositionPeriodSchema, segmentCompositionPeriodSchema]),
  })
  .superRefine((comparison, ctx) => {
    const [prior, current] = comparison.periods;
    if (prior.periodId !== "fy2025-q2" || current.periodId !== "fy2026-q2") {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Periods must be ordered as fy2025-q2 followed by fy2026-q2",
        path: ["periods"],
      });
    }

    const priorKeys = prior.segments.map((segment) => segment.key);
    const currentKeys = current.segments.map((segment) => segment.key);
    if (priorKeys.some((key, index) => key !== currentKeys[index])) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Both periods must use the same segment order",
        path: ["periods", 1, "segments"],
      });
    }
  });

export type SegmentComposition = z.infer<typeof segmentCompositionSchema>;
export type SegmentCompositionPeriod = z.infer<typeof segmentCompositionPeriodSchema>;
export type SegmentEntry = z.infer<typeof segmentEntrySchema>;

export type SegmentMetricKey = "revenue" | "operatingIncome";
export type SegmentBandLabel = "営業収益" | "営業利益";

export type SignedSegmentStackEntry = {
  key: SegmentKey;
  label: string;
  value: number;
  start: number;
  end: number;
};

export type SignedSegmentStack = {
  key: SegmentMetricKey;
  label: SegmentBandLabel;
  segments: readonly SignedSegmentStackEntry[];
  positiveTotal: number;
  negativeTotal: number;
  netTotal: number;
};

export type SegmentCompositionPeriodView = SegmentCompositionPeriod & {
  bands: readonly [SignedSegmentStack, SignedSegmentStack];
};

export type SegmentCompositionView = {
  unit: "百万円";
  periods: readonly [SegmentCompositionPeriodView, SegmentCompositionPeriodView];
  source: SourceRef;
};

export function buildSignedSegmentStack(
  segments: readonly SegmentEntry[],
  key: SegmentMetricKey,
): SignedSegmentStack {
  const label = key === "revenue" ? "営業収益" : "営業利益";
  let positiveTotal = 0;
  let negativeTotal = 0;

  const stack = segments.map((segment) => {
    const value = segment[key];
    if (value >= 0) {
      const start = positiveTotal;
      positiveTotal += value;
      return { key: segment.key, label: segment.label, value, start, end: positiveTotal };
    }

    const start = negativeTotal;
    negativeTotal += value;
    return { key: segment.key, label: segment.label, value, start, end: negativeTotal };
  });

  return {
    key,
    label,
    segments: stack,
    positiveTotal,
    negativeTotal,
    netTotal: positiveTotal + negativeTotal,
  };
}

export function buildSegmentComposition(composition: SegmentComposition): SegmentCompositionView {
  const parsed = segmentCompositionSchema.parse(composition);
  const periods = parsed.periods.map((period) => ({
    ...period,
    bands: [
      buildSignedSegmentStack(period.segments, "revenue"),
      buildSignedSegmentStack(period.segments, "operatingIncome"),
    ] as const,
  })) as unknown as SegmentCompositionView["periods"];

  return {
    unit: parsed.unit,
    periods,
    source: parsed.periods[1].source,
  };
}
