import { z } from "zod";

export const isoDateSchema = z.iso.date();
export const httpUrlSchema = z.url({ protocol: /^https?$/ });

export const amountUnitSchema = z.enum(["円", "百万円", "億円"]);
export const metricUnitSchema = z.union([amountUnitSchema, z.literal("%")]);

export const sourceRefSchema = z.object({
  label: z.string().min(1),
  url: httpUrlSchema,
  retrievedAt: isoDateSchema,
  docType: z.enum(["決算短信", "決算説明資料", "その他"]),
});

export const companySchema = z.object({
  slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  name: z.string().min(1),
  ticker: z.string().min(1).optional(),
  officialIrUrl: httpUrlSchema,
  updatedAt: isoDateSchema,
});

export const fiscalPeriodSchema = z.object({
  id: z.string().min(1),
  fiscalYear: z.number().int().positive(),
  quarter: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]),
  label: z.string().min(1),
  isCumulative: z.boolean(),
});

const provenanceSchema = z.object({
  sourceUrl: httpUrlSchema,
  retrievedAt: isoDateSchema,
});

export const financialMetricSchema = provenanceSchema.extend({
  key: z.string().min(1),
  label: z.string().min(1),
  value: z.number().finite().nullable(),
  unit: metricUnitSchema,
  yoyPercent: z.number().finite().nullable().optional(),
  previousValue: z.number().finite().nullable().optional(),
});

export const segmentSchema = provenanceSchema.extend({
  name: z.string().min(1),
  revenue: z.number().finite().nullable(),
  operatingIncome: z.number().finite().nullable(),
  unit: amountUnitSchema,
});

const profitBreakdownItemSchema = z.strictObject({
  label: z.string().min(1),
  value: z.number().finite(),
  /** 図で集約表示する場合の表示用グループ名。表では原項目をそのまま示す。 */
  group: z.string().min(1).optional(),
});

export const profitBreakdownSchema = z.strictObject({
  sourceUrl: httpUrlSchema,
  retrievedAt: isoDateSchema,
  /** 中間利益の基準指標。未指定は operatingIncome と解釈する。 */
  basisKey: z.enum(["operatingIncome", "adjustedOperatingIncome"]).optional(),
  unit: amountUnitSchema,
  operating: z.array(profitBreakdownItemSchema).min(1),
  attributable: z.array(profitBreakdownItemSchema).min(1),
});

export type ProfitBreakdown = z.infer<typeof profitBreakdownSchema>;

export const earningsSummarySchema = z
  .object({
    period: fiscalPeriodSchema,
    metrics: z.array(financialMetricSchema).min(1),
    segments: z.array(segmentSchema).optional(),
    profitBreakdown: profitBreakdownSchema.optional(),
    sources: z.array(sourceRefSchema).min(1),
  })
  .refine(
    (summary) =>
      summary.metrics.every(
        (metric) =>
          metric.previousValue == null || typeof metric.yoyPercent === "number" ||
          (metric.yoyPercent === null && metric.value != null && metric.unit !== "%"),
      ),
    { message: "前年同期値がある指標には前年比を指定し、金額の増減率が非公表なら null を明示してください" },
  );

export const presentationPointSchema = provenanceSchema.extend({
  text: z.string().min(1),
});

export const presentationSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  publishedAt: isoDateSchema,
  period: fiscalPeriodSchema,
  documentUrl: httpUrlSchema,
  summaryPoints: z.array(presentationPointSchema),
  sources: z.array(sourceRefSchema).min(1),
});

export type SourceRef = z.infer<typeof sourceRefSchema>;
export type Company = z.infer<typeof companySchema>;
export type FiscalPeriod = z.infer<typeof fiscalPeriodSchema>;
export type AmountUnit = z.infer<typeof amountUnitSchema>;
export type MetricUnit = z.infer<typeof metricUnitSchema>;
export type FinancialMetric = z.infer<typeof financialMetricSchema>;
export type Segment = z.infer<typeof segmentSchema>;
export type EarningsSummary = z.infer<typeof earningsSummarySchema>;
export type PresentationPoint = z.infer<typeof presentationPointSchema>;
export type Presentation = z.infer<typeof presentationSchema>;

export type ComparisonMetric = Omit<
  FinancialMetric,
  "value" | "previousValue" | "yoyPercent"
> & {
  value: number;
  previousValue: number;
  yoyPercent: number;
};

const comparisonMetricKeys = [
  "operatingRevenue",
  "operatingIncome",
  "netIncomeAttributableToOwners",
] as const;

export type ComparisonMetricKey = (typeof comparisonMetricKeys)[number];

export const comparisonYears = [2024, 2025, 2026] as const;

export type ComparisonYear = (typeof comparisonYears)[number];

export type ComparisonPoint = {
  year: ComparisonYear;
  label: string;
  value: number;
};

export type ComparisonSeries = {
  key: ComparisonMetricKey;
  label: string;
  unit: "百万円";
  points: readonly [ComparisonPoint, ComparisonPoint, ComparisonPoint];
  source: SourceRef;
  historySource: SourceRef;
  historyNote: string;
};

export type ComparisonHistory = {
  values: Readonly<Record<ComparisonMetricKey, number>>;
  source: SourceRef;
  note: string;
};

export function getComparisonMetrics(
  summary: EarningsSummary,
): ComparisonMetric[] {
  return comparisonMetricKeys.map((key) => {
    const metric = summary.metrics.find((candidate) => candidate.key === key);
    if (
      !metric ||
      metric.value == null ||
      metric.previousValue == null ||
      metric.yoyPercent == null
    ) {
      throw new Error(`比較対象の指標が不完全です: ${key}`);
    }
    return {
      ...metric,
      value: metric.value,
      previousValue: metric.previousValue,
      yoyPercent: metric.yoyPercent,
    };
  });
}

export function getComparisonSeries(
  summary: EarningsSummary,
  history: ComparisonHistory,
): ComparisonSeries[] {
  const historySource = sourceRefSchema.safeParse(history.source);
  const source = sourceRefSchema.safeParse(summary.sources[0]);
  if (!historySource.success || !source.success || !history.note) {
    throw new Error("比較グラフの出典が不完全です");
  }

  return getComparisonMetrics(summary).map((metric) => {
    const key = comparisonMetricKeys.find((candidate) => candidate === metric.key);
    const value2024 = key ? history.values[key] : undefined;
    if (!key || typeof value2024 !== "number" || !Number.isFinite(value2024)) {
      throw new Error(`2024年度の値が不完全です: ${metric.key}`);
    }
    if (metric.unit !== "百万円") {
      throw new Error(`比較グラフの単位が不正です: ${metric.key}`);
    }

    return {
      key,
      label: metric.label,
      unit: metric.unit,
      points: [
        { year: 2024, label: "2024年度中間期", value: value2024 },
        { year: 2025, label: "2025年度中間期", value: metric.previousValue },
        { year: 2026, label: "2026年度中間期", value: metric.value },
      ] as const,
      source: source.data,
      historySource: historySource.data,
      historyNote: history.note,
    };
  });
}
