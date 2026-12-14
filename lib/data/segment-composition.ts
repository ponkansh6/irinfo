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

export const rakutenSegmentKeys = ["internetService", "fintech", "mobile"] as const;
export type RakutenSegmentKey = (typeof rakutenSegmentKeys)[number];

export const rakutenSegmentEntrySchema = z.object({
  key: z.enum(rakutenSegmentKeys),
  label: z.string().min(1),
  revenue: z.number().int().nonnegative(),
  operatingIncome: z.number().int(),
});

export const rakutenSegmentPeriodIdSchema = z.enum(["fy2025-q3", "fy2026-q3"]);

export const rakutenSegmentCompositionPeriodSchema = z
  .object({
    periodId: rakutenSegmentPeriodIdSchema,
    periodLabel: z.string().min(1),
    segments: z.array(rakutenSegmentEntrySchema).length(rakutenSegmentKeys.length),
    totals: z.object({
      revenue: z.number().int().nonnegative(),
      internalRevenueAdjustment: z.number().int(),
      consolidatedRevenue: z.number().int().nonnegative(),
      segmentProfit: z.number().int(),
      internalProfitAdjustment: z.number().int(),
      nonGaapOperatingIncome: z.number().int(),
      nonGaapAdjustments: z.number().int(),
      operatingIncome: z.number().int(),
    }),
    source: sourceRefSchema,
    note: z.string().min(1),
  })
  .superRefine((period, ctx) => {
    const keys = period.segments.map((segment) => segment.key);
    if (keys.some((key, index) => key !== rakutenSegmentKeys[index])) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Segments must match the fixed order: internetService, fintech, mobile",
        path: ["segments"],
      });
    }

    const revenue = period.segments.reduce((sum, segment) => sum + segment.revenue, 0);
    if (revenue !== period.totals.revenue) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `Sum of segment revenues (${revenue}) must equal revenue total (${period.totals.revenue})`,
        path: ["totals", "revenue"],
      });
    }

    if (period.totals.revenue + period.totals.internalRevenueAdjustment !== period.totals.consolidatedRevenue) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "revenue + internalRevenueAdjustment must equal consolidatedRevenue",
        path: ["totals", "consolidatedRevenue"],
      });
    }

    const segmentProfit = period.segments.reduce((sum, segment) => sum + segment.operatingIncome, 0);
    if (segmentProfit !== period.totals.segmentProfit) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `Sum of segment profits (${segmentProfit}) must equal segment profit total (${period.totals.segmentProfit})`,
        path: ["totals", "segmentProfit"],
      });
    }

    if (period.totals.segmentProfit + period.totals.internalProfitAdjustment !== period.totals.nonGaapOperatingIncome) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "segmentProfit + internalProfitAdjustment must equal nonGaapOperatingIncome",
        path: ["totals", "nonGaapOperatingIncome"],
      });
    }

    if (period.totals.nonGaapOperatingIncome + period.totals.nonGaapAdjustments !== period.totals.operatingIncome) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "nonGaapOperatingIncome + nonGaapAdjustments must equal operatingIncome",
        path: ["totals", "operatingIncome"],
      });
    }
  });

export const rakutenSegmentCompositionSchema = z
  .object({
    unit: z.literal("百万円"),
    periods: z.tuple([rakutenSegmentCompositionPeriodSchema, rakutenSegmentCompositionPeriodSchema]),
  })
  .superRefine((comparison, ctx) => {
    const [prior, current] = comparison.periods;
    if (prior.periodId !== "fy2025-q3" || current.periodId !== "fy2026-q3") {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Periods must be ordered as fy2025-q3 followed by fy2026-q3",
        path: ["periods"],
      });
    }
  });

export const kddiSegmentKeys = ["telecomCore", "personalGrowth", "businessGrowth", "other"] as const;
export type KddiSegmentKey = (typeof kddiSegmentKeys)[number];

export const kddiSegmentEntrySchema = z.object({
  key: z.enum(kddiSegmentKeys),
  label: z.string().min(1),
  revenue: z.number().int().nonnegative(),
  operatingIncome: z.number().int(),
});

export const kddiSegmentPeriodIdSchema = z.enum(["fy2025-q2", "fy2026-q2"]);

export const kddiSegmentCompositionPeriodSchema = z
  .object({
    periodId: kddiSegmentPeriodIdSchema,
    periodLabel: z.string().min(1),
    segments: z.array(kddiSegmentEntrySchema).length(kddiSegmentKeys.length),
    totals: z.object({
      revenue: z.number().int().nonnegative(),
      segmentProfit: z.number().int(),
      elimination: z.number().int(),
      adjustedOperatingIncome: z.number().int(),
      adjustmentItems: z.number().int(),
      operatingIncome: z.number().int(),
    }),
    source: sourceRefSchema,
    note: z.string().min(1),
  })
  .superRefine((period, ctx) => {
    const keys = period.segments.map((segment) => segment.key);
    if (keys.some((key, index) => key !== kddiSegmentKeys[index])) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Segments must match the fixed order: telecomCore, personalGrowth, businessGrowth, other",
        path: ["segments"],
      });
    }

    // 公開値は百万円単位に丸められており、区分合計と合計欄に数百万円の丸め差が生じる。
    const revenue = period.segments.reduce((sum, segment) => sum + segment.revenue, 0);
    if (Math.abs(revenue - period.totals.revenue) > 2) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `Sum of segment revenues (${revenue}) must equal revenue total (${period.totals.revenue}) within rounding`,
        path: ["totals", "revenue"],
      });
    }

    const segmentProfit = period.segments.reduce((sum, segment) => sum + segment.operatingIncome, 0);
    if (Math.abs(segmentProfit - period.totals.segmentProfit) > 2) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `Sum of segment operating incomes (${segmentProfit}) must equal segment profit total (${period.totals.segmentProfit}) within rounding`,
        path: ["totals", "segmentProfit"],
      });
    }

    if (Math.abs(period.totals.segmentProfit + period.totals.elimination - period.totals.adjustedOperatingIncome) > 1) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "segmentProfit + elimination must equal adjustedOperatingIncome within rounding",
        path: ["totals", "adjustedOperatingIncome"],
      });
    }

    if (Math.abs(period.totals.adjustedOperatingIncome + period.totals.adjustmentItems - period.totals.operatingIncome) > 1) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "adjustedOperatingIncome + adjustmentItems must equal operatingIncome within rounding",
        path: ["totals", "operatingIncome"],
      });
    }
  });

export const kddiSegmentCompositionSchema = z
  .object({
    unit: z.literal("百万円"),
    periods: z.tuple([kddiSegmentCompositionPeriodSchema, kddiSegmentCompositionPeriodSchema]),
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
  });

export const softbankSegmentKeys = ["consumer", "enterprise", "distribution", "mediaEc", "finance", "other"] as const;
export type SoftbankSegmentKey = (typeof softbankSegmentKeys)[number];

export const softbankSegmentEntrySchema = z.object({
  key: z.enum(softbankSegmentKeys),
  label: z.string().min(1),
  revenue: z.number().int().nonnegative(),
  operatingIncome: z.number().int(),
});

export const softbankSegmentPeriodIdSchema = z.enum(["fy2025-q2", "fy2026-q2"]);

export const softbankSegmentCompositionPeriodSchema = z
  .object({
    periodId: softbankSegmentPeriodIdSchema,
    periodLabel: z.string().min(1),
    segments: z.array(softbankSegmentEntrySchema).length(softbankSegmentKeys.length),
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
    if (keys.some((key, index) => key !== softbankSegmentKeys[index])) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Segments must match the fixed order: consumer, enterprise, distribution, mediaEc, finance, other",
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

export const softbankSegmentCompositionSchema = z
  .object({
    unit: z.literal("百万円"),
    periods: z.tuple([softbankSegmentCompositionPeriodSchema, softbankSegmentCompositionPeriodSchema]),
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
  });

export type SegmentComposition = z.infer<typeof segmentCompositionSchema>;
export type SegmentCompositionPeriod = z.infer<typeof segmentCompositionPeriodSchema>;
export type SegmentEntry = z.infer<typeof segmentEntrySchema>;
export type RakutenSegmentComposition = z.infer<typeof rakutenSegmentCompositionSchema>;
export type RakutenSegmentCompositionPeriod = z.infer<typeof rakutenSegmentCompositionPeriodSchema>;
export type RakutenSegmentEntry = z.infer<typeof rakutenSegmentEntrySchema>;
export type KddiSegmentComposition = z.infer<typeof kddiSegmentCompositionSchema>;
export type KddiSegmentCompositionPeriod = z.infer<typeof kddiSegmentCompositionPeriodSchema>;
export type KddiSegmentEntry = z.infer<typeof kddiSegmentEntrySchema>;
export type SoftbankSegmentComposition = z.infer<typeof softbankSegmentCompositionSchema>;
export type SoftbankSegmentCompositionPeriod = z.infer<typeof softbankSegmentCompositionPeriodSchema>;
export type SoftbankSegmentEntry = z.infer<typeof softbankSegmentEntrySchema>;

export type SegmentMetricKey = "revenue" | "operatingIncome";
export type SegmentBandLabel = string;

export type SignedSegmentStackEntry<K extends string = string> = {
  key: K;
  label: string;
  value: number;
  start: number;
  end: number;
};

export type SignedSegmentStack<K extends string = string> = {
  key: SegmentMetricKey;
  label: SegmentBandLabel;
  segments: readonly SignedSegmentStackEntry<K>[];
  positiveTotal: number;
  negativeTotal: number;
  netTotal: number;
};

export type SegmentCompositionPeriodView<K extends string = SegmentKey> = {
  periodId: string;
  periodLabel: string;
  segments: readonly { key: K; label: string; revenue: number; operatingIncome: number }[];
  totals: Record<string, number>;
  source: SourceRef;
  note: string;
  bands: readonly [SignedSegmentStack<K>, SignedSegmentStack<K>];
};

export type SegmentCompositionView<K extends string = SegmentKey> = {
  unit: "百万円";
  periods: readonly [SegmentCompositionPeriodView<K>, SegmentCompositionPeriodView<K>];
  source: SourceRef;
  note?: string;
  display?: {
    labels?: {
      revenue?: string;
      profit?: string;
      revenueTotal?: string;
      profitTotal?: string;
      comparisonPhrase?: string;
      captionRevenue?: string;
      captionProfit?: string;
    };
    notes?: {
      revenueNote?: string;
    };
  };
};

type SegmentCompositionInputPeriod<K extends string> = Omit<SegmentCompositionPeriodView<K>, "bands">;

export function buildSignedSegmentStack<K extends string>(
  segments: readonly { key: K; label: string; revenue?: number; operatingIncome?: number; [k: string]: any }[],
  key: SegmentMetricKey,
  bandLabel = key === "revenue" ? "営業収益" : "営業利益",
): SignedSegmentStack<K> {
  let positiveTotal = 0;
  let negativeTotal = 0;

  const stack = segments.map((segment) => {
    const value = Number(segment[key] ?? 0);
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
    label: bandLabel,
    segments: stack,
    positiveTotal,
    negativeTotal,
    netTotal: positiveTotal + negativeTotal,
  };
}

export function buildSegmentComposition<K extends string = SegmentKey>(
  composition: {
    unit: "百万円";
    periods: readonly [SegmentCompositionInputPeriod<K>, SegmentCompositionInputPeriod<K>];
  },
  revenueBandLabel = "営業収益",
  profitBandLabel = "営業利益",
  display?: SegmentCompositionView<K>["display"],
  note?: string,
): SegmentCompositionView<K> {
  const mapPeriod = (period: SegmentCompositionInputPeriod<K>): SegmentCompositionPeriodView<K> => ({
    ...period,
    bands: [
      buildSignedSegmentStack(period.segments, "revenue", revenueBandLabel),
      buildSignedSegmentStack(period.segments, "operatingIncome", profitBandLabel),
    ] as const,
  });
  const periods: SegmentCompositionView<K>["periods"] = [
    mapPeriod(composition.periods[0]),
    mapPeriod(composition.periods[1]),
  ];

  return {
    unit: composition.unit,
    periods,
    source: composition.periods[composition.periods.length - 1].source,
    note,
    display,
  };
}
