import { z } from "zod";
import { sourceRefSchema, type SourceRef } from "@/lib/data/schema";

export const segmentKeys = ["ict", "global", "regional", "other"] as const;
export type SegmentKey = (typeof segmentKeys)[number];

export const segmentEntrySchema = z.object({
  key: z.enum(segmentKeys),
  label: z.string().min(1),
  revenue: z.number().int(),
  operatingIncome: z.number().int(),
});

export const segmentCompositionSchema = z
  .object({
    periodId: z.literal("fy2026-q2"),
    periodLabel: z.string().min(1),
    unit: z.literal("百万円"),
    segments: z.array(segmentEntrySchema).length(4),
    totals: z.object({
      revenue: z.number().int(),
      segmentProfit: z.number().int(),
      elimination: z.number().int(),
      operatingIncome: z.number().int(),
    }),
    source: sourceRefSchema,
    note: z.string().min(1),
  })
  .superRefine((val, ctx) => {
    // 1. key が segmentKeys の固定順で重複なし
    const keys = val.segments.map((s) => s.key);
    if (keys.length !== segmentKeys.length || keys.some((k, i) => k !== segmentKeys[i])) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Segments must match the fixed order: ict, global, regional, other",
        path: ["segments"],
      });
    }

    // 2. Σrevenue === totals.revenue
    const sumRevenue = val.segments.reduce((acc, s) => acc + s.revenue, 0);
    if (sumRevenue !== val.totals.revenue) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `Sum of segment revenues (${sumRevenue}) must equal total revenue (${val.totals.revenue})`,
        path: ["totals", "revenue"],
      });
    }

    // 3. ΣoperatingIncome === totals.segmentProfit
    const sumIncome = val.segments.reduce((acc, s) => acc + s.operatingIncome, 0);
    if (sumIncome !== val.totals.segmentProfit) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `Sum of segment operating incomes (${sumIncome}) must equal segment profit total (${val.totals.segmentProfit})`,
        path: ["totals", "segmentProfit"],
      });
    }

    // 4. totals.segmentProfit + totals.elimination === totals.operatingIncome
    if (val.totals.segmentProfit + val.totals.elimination !== val.totals.operatingIncome) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "segmentProfit + elimination must equal operatingIncome",
        path: ["totals", "operatingIncome"],
      });
    }
  });

export type SegmentComposition = z.infer<typeof segmentCompositionSchema>;

export type SegmentShare = {
  key: SegmentKey;
  label: string;
  value: number;
  rawPercent: number;
  tenths: number;
  percent: number;
};

export type SegmentBand = {
  key: "revenue" | "operatingIncome";
  label: "営業収益" | "営業利益";
  total: number;
  shares: readonly SegmentShare[];
  denominatorNote: string;
};

export type SegmentCompositionView = {
  periodLabel: string;
  unit: "百万円";
  bands: readonly [SegmentBand, SegmentBand];
  elimination: number;
  operatingIncome: number;
  source: SourceRef;
  note: string;
};

export function calculateSegmentShares(
  values: readonly { key: SegmentKey; label: string; value: number }[],
  total: number,
): SegmentShare[] {
  if (!Number.isInteger(total) || total <= 0) {
    throw new Error("Total must be a positive integer");
  }

  let sumValue = 0;
  const seenKeys = new Set<SegmentKey>();
  for (const item of values) {
    if (!Number.isInteger(item.value) || item.value < 0) {
      throw new Error("Segment value must be a non-negative integer");
    }
    if (seenKeys.has(item.key)) {
      throw new Error(`Duplicate segment key: ${item.key}`);
    }
    seenKeys.add(item.key);
    sumValue += item.value;
  }

  if (sumValue !== total) {
    throw new Error(`Sum of segment values (${sumValue}) must equal total (${total})`);
  }

  const sortedValues = [...values].sort(
    (a, b) => segmentKeys.indexOf(a.key) - segmentKeys.indexOf(b.key),
  );

  const items = sortedValues.map((item) => {
    const product = item.value * 1000;
    const base = Math.floor(product / total);
    const remainder = product % total;
    return {
      ...item,
      base,
      remainder,
      rawPercent: (item.value * 100) / total,
    };
  });

  const sumBase = items.reduce((acc, item) => acc + item.base, 0);
  const diff = 1000 - sumBase;

  // sort items for distribution: remainder descending, then fixed order (segmentKeys index)
  const sortedIndices = items
    .map((item, idx) => ({ ...item, idx }))
    .sort((a, b) => {
      if (b.remainder !== a.remainder) {
        return b.remainder - a.remainder;
      }
      return segmentKeys.indexOf(a.key) - segmentKeys.indexOf(b.key);
    })
    .map((item) => item.idx);

  const distributed = new Set<number>();
  for (let i = 0; i < diff; i++) {
    const idx = sortedIndices[i];
    if (idx !== undefined) {
      distributed.add(idx);
    }
  }

  return items.map((item, idx) => {
    const tenths = item.base + (distributed.has(idx) ? 1 : 0);
    return {
      key: item.key,
      label: item.label,
      value: item.value,
      rawPercent: item.rawPercent,
      tenths,
      percent: tenths / 10,
    };
  });
}

export function buildSegmentComposition(composition: SegmentComposition): SegmentCompositionView {
  const parsed = segmentCompositionSchema.parse(composition);

  const revenueValues = parsed.segments.map((s) => ({
    key: s.key,
    label: s.label,
    value: s.revenue,
  }));
  const revenueShares = calculateSegmentShares(revenueValues, parsed.totals.revenue);

  const incomeValues = parsed.segments.map((s) => ({
    key: s.key,
    label: s.label,
    value: s.operatingIncome,
  }));
  const incomeShares = calculateSegmentShares(incomeValues, parsed.totals.segmentProfit);

  const revenueBand: SegmentBand = {
    key: "revenue",
    label: "営業収益",
    total: parsed.totals.revenue,
    shares: revenueShares,
    denominatorNote: `連結営業収益 ${parsed.totals.revenue.toLocaleString()} 百万円`,
  };

  const incomeBand: SegmentBand = {
    key: "operatingIncome",
    label: "営業利益",
    total: parsed.totals.segmentProfit,
    shares: incomeShares,
    denominatorNote: `セグメント利益合計 ${parsed.totals.segmentProfit.toLocaleString()} 百万円`,
  };

  return {
    periodLabel: parsed.periodLabel,
    unit: parsed.unit,
    bands: [revenueBand, incomeBand],
    elimination: parsed.totals.elimination,
    operatingIncome: parsed.totals.operatingIncome,
    source: parsed.source,
    note: parsed.note,
  };
}
