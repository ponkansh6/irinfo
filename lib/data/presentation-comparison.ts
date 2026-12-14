import { z } from "zod";
import { httpUrlSchema } from "./schema";

export const PRESENTATION_COMPARISON_SOURCE_URLS = {
  current: "https://group.ntt/jp/ir/library/presentation/2026/261104.pdf",
  currentConference:
    "https://group.ntt/jp/corporate/press_conference/2026/11/261104.html",
  currentQa: "https://ntt-ir.webcdn.stream.ne.jp/20261104/text/jp/Gx82rKWa/index.html",
  currentTranscript:
    "https://earningsapi.io/transcripts/ntt-inc_9432_earnings_call_transcript_2026-11-04",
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
  additionalRetrievedAtByUrl: Readonly<Record<string, string>> = {},
) {
  const sourceRefBaseSchema = z.object({
    label: z.string().min(1),
    url: httpUrlSchema,
    docType: z.enum(["決算短信", "決算説明資料", "その他"]).optional(),
  });
  const sourceRefSchema = sourceRefBaseSchema.extend({
    retrievedAt: z.literal(retrievedAtLiteral),
  });
  const additionalSourceRefSchema = sourceRefBaseSchema.extend({
    retrievedAt: z.string(),
  }).superRefine((source, ctx) => {
    const expectedRetrievedAt = additionalRetrievedAtByUrl[source.url] ?? retrievedAtLiteral;
    if (source.retrievedAt !== expectedRetrievedAt) {
      ctx.addIssue({
        code: "custom",
        message: `出典URLに登録された取得日（${expectedRetrievedAt}）と一致しません`,
        path: ["retrievedAt"],
      });
    }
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
      additionalSources: z.array(additionalSourceRefSchema).optional(),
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

export const presentationComparisonSchema = createPresentationComparisonSchema("2026-11-26", {
  [PRESENTATION_COMPARISON_SOURCE_URLS.currentQa]: "2026-12-12",
  [PRESENTATION_COMPARISON_SOURCE_URLS.currentTranscript]: "2026-12-12",
});
export const rakutenPresentationComparisonSchema = createPresentationComparisonSchema("2026-11-29", {
  "https://corp.rakuten.co.jp/investors/assets/doc/documents/26Q3tanshin_J.pdf": "2026-12-12",
});

export const KDDI_PRESENTATION_COMPARISON_SOURCE_URLS = {
  current:
    "https://www.kddi.com/content/dam/kddi-com/extlib/files/corporate/ir/library/presentation/2027/pdf/kddi_261106_main_X5IBau.pdf",
  currentQa:
    "https://www.kddi.com/content/dam/kddi-com/extlib/files/corporate/ir/library/presentation/2027/pdf/kddi_261106_qa_RMobHu.pdf",
} as const;

export const kddiPresentationComparisonSchema =
  createPresentationComparisonSchema("2026-12-13");

export const SOFTBANK_PRESENTATION_COMPARISON_SOURCE_URLS = {
  current:
    "https://www.softbank.jp/corp/set/data/ir/documents/presentations/fy2026/results/pdf/sbkk_earnings_presentation_20261109.pdf",
} as const;

export const softbankPresentationComparisonSchema =
  createPresentationComparisonSchema("2026-12-14");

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

const currentQaSource: SourceRef<string> = {
  label: "2026年度第2四半期決算説明会 質疑応答",
  url: PRESENTATION_COMPARISON_SOURCE_URLS.currentQa,
  retrievedAt: "2026-12-12",
  docType: "その他",
};

const currentTranscriptSource: SourceRef<string> = {
  label: "2026年度第2四半期決算説明会トランスクリプト（EarningsAPI、非公式）",
  url: PRESENTATION_COMPARISON_SOURCE_URLS.currentTranscript,
  retrievedAt: "2026-12-12",
  docType: "その他",
};

const stanceOnResultsLead =
  "ドコモの回復が総合ICT事業を支えた一方、グローバル・ソリューション事業では前年の一時利益の反動が大きく、連結では減益となった。";

const stanceOnResultsBlocks = [
  {
    label: "調整後の増益は下期も続くか",
    paragraphs: [
      "前年度のデータセンターREIT化に伴う利益の反動が減益の主因となった。会社はこの影響を除けば増益基調と説明しているが、案件構成で成長率が振れ、顧客との関係から下期の詳細をまだ開示できないとしている。",
    ],
  },
  {
    label: "ドコモの顧客基盤と収入",
    paragraphs: [
      "ドコモ MAXなどの料金プランを通じて顧客単価が改善し、他社からの契約流入も通信収入を支えた。",
    ],
  },
  {
    label: "通信事業を支える金融サービス",
    paragraphs: [
      "通信品質の改善や顧客獲得に費用がかかるなか、金融を中心とするスマートライフ事業の成長が総合ICT事業の収益を補った。",
    ],
  },
];

const topicsLead =
  "質疑応答では、通信事業の回復を継続的な利益成長につなげられるか、またデータセンター移管益が今後も続くかが焦点となった。";

const topicsBlocks = [
  {
    label: "販促費を抑えながら契約純増を維持できるか",
    paragraphs: [
      "ドコモは顧客単価とMNP純増の改善を進めている。会社は前年を大きく上回る販促費を想定していないと説明したが、競合の施策と下期の市場環境を見極めるとしており、獲得効率の改善が定着したかは今後の確認点となる。",
    ],
  },
  {
    label: "料金改定はコスト増を補えるか",
    paragraphs: [
      "質疑応答で経営陣は、料金改定の背景にコスト上昇への対応を挙げた。通信量の増加に備えてネットワーク品質改善への投資も増やしており、値上げ分がそのまま利益増になる構造ではない。",
    ],
  },
  {
    label: "データセンター移管益は来期も続くか",
    paragraphs: [
      "当期にも移管益が含まれていた。質疑応答では翌年度以降の具体的な移管計画は示されず、調整後の増益を毎期続く成長と同一視できない。",
    ],
  },
  {
    label: "金融事業の運営をどう再編するか",
    paragraphs: [
      "NTTドコモ・フィナンシャルグループ体制へ移行し、金融サービスの事業運営を再編した。",
    ],
  },
  {
    label: "AI・衛星通信サービスをどう広げるか",
    paragraphs: [
      "GPUaaSやStarlink Directの国際ローミングなど、中期経営戦略に沿ったサービス展開が進んだ。",
    ],
  },
];

export const presentationComparison: PresentationComparison = presentationComparisonSchema.parse([
  {
    id: "stanceOnResults",
    label: "決算に対する会社スタンス",
    current: {
      term: "current",
      termLabel: "当期",
      periodLabel: "2026年度第2四半期",
      statement: stanceOnResultsLead + stanceOnResultsBlocks.flatMap((block) => block.paragraphs).join(""),
      lead: [text(stanceOnResultsLead)],
      blocks: stanceOnResultsBlocks.map((block) => ({
        label: block.label,
        paragraphs: block.paragraphs.map((paragraph) => [text(paragraph)]),
      })),
      source: currentSource,
      additionalSources: [currentConferenceSource, currentQaSource, currentTranscriptSource],
    },
  },
  {
    id: "topics",
    label: "注目トピック",
    current: {
      term: "current",
      termLabel: "当期",
      periodLabel: "2026年度第2四半期",
      statement: topicsLead + topicsBlocks.flatMap((block) => block.paragraphs).join(""),
      lead: [text(topicsLead)],
      blocks: topicsBlocks.map((block) => ({
        label: block.label,
        paragraphs: block.paragraphs.map((paragraph) => [text(paragraph)]),
      })),
      source: currentSource,
      additionalSources: [currentQaSource, currentTranscriptSource, currentConferenceSource],
    },
  },
]);
