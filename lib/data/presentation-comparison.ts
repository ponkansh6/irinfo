import { z } from "zod";
import { httpUrlSchema } from "./schema";

export const PRESENTATION_COMPARISON_SOURCE_URLS = {
  current: "https://group.ntt/jp/ir/library/presentation/2026/261104.pdf",
  currentConference:
    "https://group.ntt/jp/corporate/press_conference/2026/11/261104.html",
} as const;

export const RAKUTEN_PRESENTATION_COMPARISON_SOURCE_URLS = {
  current: "https://corp.rakuten.co.jp/investors/assets/doc/documents/26Q3PPT_J.pdf",
  currentTranscript: "https://corp.rakuten.co.jp/investors/assets/doc/documents/26Q3transcript_J.pdf",
} as const;

const inlineSegmentSchema = z.object({
  text: z.string().min(1),
  emphasis: z.enum(["metric", "turn"]).optional(),
});

const statementBlockSchema = z.object({
  label: z.string().min(1).optional(),
  paragraphs: z.array(z.array(inlineSegmentSchema)),
  items: z.array(z.array(inlineSegmentSchema)).optional(),
});

type StructuredStatementShape = {
  lead: readonly { readonly text: string }[];
  blocks: readonly {
    readonly paragraphs: readonly (readonly { readonly text: string }[])[];
    readonly items?: readonly (readonly { readonly text: string }[])[];
  }[];
};

export function structuredStatement(entry: StructuredStatementShape): string {
  const segments = [
    ...entry.lead,
    ...entry.blocks.flatMap((block) => [
      ...block.paragraphs.flat(),
      ...(block.items ?? []).flat(),
    ]),
  ];
  return segments.map((segment) => segment.text).join("");
}

export function createPresentationComparisonSchema<TSource extends string = "2026-11-26">(
  retrievedAtLiteral: TSource = "2026-11-26" as TSource,
) {
  const sourceRefSchema = z.object({
    label: z.string().min(1),
    url: httpUrlSchema,
    retrievedAt: z.literal(retrievedAtLiteral),
    docType: z.enum(["決算短信", "決算説明資料", "その他"]).optional(),
  });

  const comparisonEntrySchema = z
    .object({
      term: z.literal("current"),
      termLabel: z.literal("当期"),
      periodLabel: z.string().min(1),
      statement: z.string().min(1),
      lead: z.array(inlineSegmentSchema).optional().default([]),
      blocks: z.array(statementBlockSchema),
      source: sourceRefSchema,
      note: z.string().min(1).optional(),
      additionalSources: z.array(sourceRefSchema).optional(),
    })
    .strict()
    .superRefine((entry, ctx) => {
      if (structuredStatement(entry) !== entry.statement) {
        ctx.addIssue({
          code: "custom",
          message: "構造化本文が確定稿の本文と一致しません",
          path: ["blocks"],
        });
      }
    });

  const viewpointIdSchema = z.enum(["stanceOnResults", "topics"]);

  const comparisonViewpointSchema = z.object({
    id: viewpointIdSchema,
    label: z.string().min(1),
    current: comparisonEntrySchema,
  }).strict();

  return z.tuple([comparisonViewpointSchema, comparisonViewpointSchema]).superRefine((viewpoints, ctx) => {
    if (viewpoints[0].id !== "stanceOnResults" || viewpoints[1].id !== "topics") {
      ctx.addIssue({ code: "custom", message: "観点は決算スタンス、注目トピックの順に指定してください" });
    }
  });
}

export const presentationComparisonSchema = createPresentationComparisonSchema("2026-11-26");
export const rakutenPresentationComparisonSchema = createPresentationComparisonSchema("2026-11-29");

export type SourceRef<TSource extends string = "2026-11-26"> = {
  label: string;
  url: string;
  retrievedAt: TSource;
  docType?: "決算短信" | "決算説明資料" | "その他";
};
export type InlineSegment = z.infer<typeof inlineSegmentSchema>;
export type StatementBlock = z.infer<typeof statementBlockSchema>;
type ComparisonTuple<TSource extends string = "2026-11-26"> = z.infer<
  ReturnType<typeof createPresentationComparisonSchema<TSource>>
>;
export type ComparisonViewpoint<TSource extends string = "2026-11-26"> = ComparisonTuple<TSource>[number];
export type ComparisonEntry<TSource extends string = "2026-11-26"> = ComparisonViewpoint<TSource>["current"];
export type PresentationComparison<TSource extends string = "2026-11-26"> = ComparisonTuple<TSource>;
export type AnyPresentationComparison = PresentationComparison<string>;
export type AnyComparisonEntry = ComparisonEntry<string>;

const text = (value: string): InlineSegment => ({ text: value });
const currentSource: SourceRef = {
  label: "2026年度第2四半期決算プレゼンテーション",
  url: PRESENTATION_COMPARISON_SOURCE_URLS.current,
  retrievedAt: "2026-11-26",
};

const currentConferenceSource: SourceRef = {
  label: "2026年度第2四半期決算について(社長記者会見)",
  url: PRESENTATION_COMPARISON_SOURCE_URLS.currentConference,
  retrievedAt: "2026-11-26",
};

const stanceOnResultsParagraphs = [
  "前年度のデータセンターREIT化による一時利益の反動が、当期の減益要因となった。会社はその反動を除けばグローバル・ソリューション事業も増益基調と説明している。",
  "ドコモでは顧客一人あたりの収入改善と携帯電話番号持ち運び制度での契約純増が続き、モバイル通信収入を支えた。",
];

const topicsParagraphs = [
  "GPUaaSやStarlink Directの国際ローミングなど、中期経営戦略に沿ったサービス展開が進んだ。",
  "金融事業はNTTドコモ・フィナンシャルグループ体制へ移行し、事業運営を再編した。",
];

export const presentationComparison: PresentationComparison = presentationComparisonSchema.parse([
  {
    id: "stanceOnResults",
    label: "決算に対する会社スタンス",
    current: {
      term: "current",
      termLabel: "当期",
      periodLabel: "2026年度第2四半期",
      statement: stanceOnResultsParagraphs.join(""),
      blocks: [
        {
          label: "当期の業績要因",
          paragraphs: stanceOnResultsParagraphs.map((paragraph) => [text(paragraph)]),
        },
      ],
      source: currentSource,
      additionalSources: [currentConferenceSource],
    },
  },
  {
    id: "topics",
    label: "注目トピック",
    current: {
      term: "current",
      termLabel: "当期",
      periodLabel: "2026年度第2四半期",
      statement: topicsParagraphs.join(""),
      blocks: [
        {
          paragraphs: [],
          items: topicsParagraphs.map((paragraph) => [text(paragraph)]),
        },
      ],
      source: currentSource,
    },
  },
]);
