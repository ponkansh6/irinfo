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
});

export const segmentSchema = provenanceSchema.extend({
  name: z.string().min(1),
  revenue: z.number().finite().nullable(),
  operatingIncome: z.number().finite().nullable(),
  unit: amountUnitSchema,
});

export const guidanceSchema = provenanceSchema.extend({
  label: z.string().min(1),
  value: z.number().finite().nullable(),
  unit: metricUnitSchema,
});

export const earningsSummarySchema = z.object({
  period: fiscalPeriodSchema,
  metrics: z.array(financialMetricSchema).min(1),
  segments: z.array(segmentSchema).optional(),
  guidance: guidanceSchema.optional(),
  sources: z.array(sourceRefSchema).min(1),
});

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
export type Guidance = z.infer<typeof guidanceSchema>;
export type EarningsSummary = z.infer<typeof earningsSummarySchema>;
export type PresentationPoint = z.infer<typeof presentationPointSchema>;
export type Presentation = z.infer<typeof presentationSchema>;
