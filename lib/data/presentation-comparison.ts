import { z } from "zod";
import { httpUrlSchema } from "./schema";

export const PRESENTATION_COMPARISON_SOURCE_URLS = {
  previous: "https://group.ntt/jp/ir/library/presentation/2026/260806.pdf",
  current: "https://group.ntt/jp/ir/library/presentation/2026/261104.pdf",
  previousOutlook: "https://group.ntt/jp/ir/library/presentation/2025/260508.pdf",
  previousConference:
    "https://group.ntt/jp/corporate/press_conference/2026/08/260806.html",
  previousOutlookConference:
    "https://group.ntt/jp/corporate/press_conference/2026/05/260508.html",
  currentConference:
    "https://group.ntt/jp/corporate/press_conference/2026/11/261104.html",
} as const;

export const RAKUTEN_PRESENTATION_COMPARISON_SOURCE_URLS = {
  previous: "https://corp.rakuten.co.jp/investors/assets/doc/documents/26Q2PPT_J.pdf",
  current: "https://corp.rakuten.co.jp/investors/assets/doc/documents/26Q3PPT_J.pdf",
  previousTranscript: "https://corp.rakuten.co.jp/investors/assets/doc/documents/26Q2transcript_J.pdf",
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
      term: z.enum(["previous", "current"]),
      termLabel: z.string().min(1),
      periodLabel: z.string().min(1),
      statement: z.string().min(1),
      visualStatement: z.string().min(1).optional(),
      lead: z.array(inlineSegmentSchema),
      blocks: z.array(statementBlockSchema),
      source: sourceRefSchema,
      note: z.string().min(1).optional(),
      additionalSources: z.array(sourceRefSchema).optional(),
    })
    .superRefine((entry, ctx) => {
      if (structuredStatement(entry) !== entry.statement) {
        ctx.addIssue({
          code: "custom",
          message: "構造化本文が確定稿の本文と一致しません",
          path: ["blocks"],
        });
      }
    });

  const viewpointIdSchema = z.enum([
    "stanceOnResults",
    "futureOutlook",
    "topics",
  ]);

  const comparisonViewpointSchema = z.object({
    id: viewpointIdSchema,
    label: z.string().min(1),
    previous: comparisonEntrySchema,
    current: comparisonEntrySchema,
  });

  return z
    .tuple([
      comparisonViewpointSchema,
      comparisonViewpointSchema,
      comparisonViewpointSchema,
    ])
    .superRefine((viewpoints, ctx) => {
      const expectedIds = ["stanceOnResults", "futureOutlook", "topics"] as const;
      viewpoints.forEach((viewpoint, index) => {
        if (viewpoint.id !== expectedIds[index]) {
          ctx.addIssue({
            code: "custom",
            message: "観点の順序が不正です",
            path: [index, "id"],
          });
        }
      });

      const noted = viewpoints
        .flatMap((viewpoint, index) => [
          { viewpoint, index, entry: viewpoint.previous, term: "previous" as const },
          { viewpoint, index, entry: viewpoint.current, term: "current" as const },
        ])
        .filter(({ entry }) => entry.note !== undefined);

      if (
        noted.length !== 1 ||
        noted[0].viewpoint.id !== "futureOutlook" ||
        noted[0].term !== "previous"
      ) {
        ctx.addIssue({
          code: "custom",
          message: "注記は今後の予想スタンスの前期側にのみ付与できます",
        });
      }

      const additional = viewpoints
        .flatMap((viewpoint) => [
          { id: viewpoint.id, term: "previous" as const, entry: viewpoint.previous },
          { id: viewpoint.id, term: "current" as const, entry: viewpoint.current },
        ])
        .filter(({ entry }) => entry.additionalSources !== undefined);

      const allowed = [
        { id: "stanceOnResults", term: "previous" },
        { id: "stanceOnResults", term: "current" },
        { id: "futureOutlook", term: "previous" },
        { id: "futureOutlook", term: "current" },
      ];
      if (
        additional.length !== allowed.length ||
        !allowed.every(({ id, term }) =>
          additional.some(
            (item) =>
              item.id === id &&
              item.term === term &&
              item.entry.additionalSources?.length === 1,
          ),
        )
      ) {
        ctx.addIssue({
          code: "custom",
          message: "追加出典は決算スタンスと予想スタンスの前期/当期にのみ1件付与できます",
        });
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
export type ComparisonEntry<TSource extends string = "2026-11-26"> = ComparisonViewpoint<TSource>["previous"];
export type PresentationComparison<TSource extends string = "2026-11-26"> = ComparisonTuple<TSource>;
export type AnyPresentationComparison = PresentationComparison<string>;
export type AnyComparisonEntry = ComparisonEntry<string>;

const text = (value: string): InlineSegment => ({ text: value });
const metric = (value: string): InlineSegment => ({ text: value, emphasis: "metric" });
const turn = (value: string): InlineSegment => ({ text: value, emphasis: "turn" });

const previousSource: SourceRef = {
  label: "2026年度第1四半期決算プレゼンテーション",
  url: PRESENTATION_COMPARISON_SOURCE_URLS.previous,
  retrievedAt: "2026-11-26",
};

const currentSource: SourceRef = {
  label: "2026年度第2四半期決算プレゼンテーション",
  url: PRESENTATION_COMPARISON_SOURCE_URLS.current,
  retrievedAt: "2026-11-26",
};

const previousOutlookSource: SourceRef = {
  label: "2025年度通期決算",
  url: PRESENTATION_COMPARISON_SOURCE_URLS.previousOutlook,
  retrievedAt: "2026-11-26",
};

const previousConferenceSource: SourceRef = {
  label: "2026年度第1四半期決算について(社長記者会見)",
  url: PRESENTATION_COMPARISON_SOURCE_URLS.previousConference,
  retrievedAt: "2026-11-26",
};

const previousOutlookConferenceSource: SourceRef = {
  label: "2025年度決算について(社長記者会見)",
  url: PRESENTATION_COMPARISON_SOURCE_URLS.previousOutlookConference,
  retrievedAt: "2026-11-26",
};

const currentConferenceSource: SourceRef = {
  label: "2026年度第2四半期決算について(社長記者会見)",
  url: PRESENTATION_COMPARISON_SOURCE_URLS.currentConference,
  retrievedAt: "2026-11-26",
};

export const presentationComparison: PresentationComparison =
  presentationComparisonSchema.parse([
    {
      id: "stanceOnResults",
      label: "決算に対する会社スタンス",
      previous: {
        term: "previous",
        termLabel: "前期",
        periodLabel: "2026年度第1四半期",
        statement:
          "「対前年増収・増益」「営業収益は過去最高を更新」。営業収益は対前年+10.9%、営業利益は+4.9%。全セグメントが増益。データグループ：国内外の事業成長が増収を牽引した。ドコモ：金融を中心としたスマートライフ事業の拡大も増収を牽引した。為替：増収額のうち約750億円の影響があった。モバイル通信サービス収入：コンシューマーの減収幅が前年の約140億円から約14億円へ縮小した（約10分の1）。ARPUの改善とMNPのプラス推移が示された。増益側：スマートライフ事業とデータグループが増益。コスト側：ドコモは顧客基盤強化とモバイルネットワーク品質改善へコストを投下。結果：増益がコスト投下を上回った。",
        lead: [text("「対前年増収・増益」「営業収益は過去最高を更新」"), text("。")],
        blocks: [
          {
            label: "全体の推移",
            paragraphs: [
              [
                text("営業収益は対前年"),
                metric("+10.9%"),
                text("、営業利益は"),
                metric("+4.9%"),
                text("。"),
              ],
              [text("全セグメントが増益。")],
            ],
          },
          {
            label: "増収要因",
            paragraphs: [],
            items: [
              [
                text(
                  "データグループ：国内外の事業成長が増収を牽引した。",
                ),
              ],
              [
                text(
                  "ドコモ：金融を中心としたスマートライフ事業の拡大も増収を牽引した。",
                ),
              ],
              [
                text("為替：増収額のうち"),
                metric("約750億円"),
                text("の影響があった。"),
              ],
              [
                text(
                  "モバイル通信サービス収入：コンシューマーの減収幅が前年の",
                ),
                metric("約140億円"),
                text("から"),
                metric("約14億円"),
                text("へ縮小した（"),
                turn("約10分の1"),
                text("）。ARPUの改善とMNPのプラス推移が示された。"),
              ],
            ],
          },
          {
            label: "増益要因",
            paragraphs: [],
            items: [
              [
                text("増益側：スマートライフ事業とデータグループが増益。"),
              ],
              [
                text(
                  "コスト側：ドコモは顧客基盤強化とモバイルネットワーク品質改善へコストを投下。",
                ),
              ],
              [
                text("結果：増益がコスト投下を上回った。"),
              ],
            ],
          },
        ],
        source: previousSource,
        additionalSources: [previousConferenceSource],
      },
      current: {
        term: "current",
        termLabel: "当期",
        periodLabel: "2026年度第2四半期",
        statement:
          "「対前年増収・減益」。営業収益は過去最高を更新した一方、営業利益は対前年▲12.2%。総合ICT事業：+2,494億円の増収で、増収を牽引した。グローバル・ソリューション事業：+2,563億円の増収で、増収を牽引した。為替：増収のうち1,370億円の影響。ドコモ：MNPのプラスを維持している。ARPUの改善により、モバイル通信サービス収入の改善基調が継続している。減益の主因は、前年度に実施したデータセンターのREIT化に伴う一過性利益の反動減（約1,300億円）。セグメント別：減益はグローバル・ソリューション事業に集中した。総合ICT事業は増収・微増益。反動減を除いた場合：グローバル・ソリューション事業も増益で、グループ全体でも対前年増益・想定通りの進捗。",
        visualStatement:
          "「対前年増収・減益」。営業収益は過去最高を更新した一方、営業利益は対前年▲12.2%。増収は総合ICT事業(+2,494億円)とグローバル・ソリューション事業(+2,563億円)が牽引した。減益の主因はグローバル・ソリューション事業の減益で、総合ICT事業は増収・微増益。減益はグローバル・ソリューション事業に集中した。",
        lead: [text("「対前年増収・減益」"), text("。")],
        blocks: [
          {
            label: "全体の推移",
            paragraphs: [
              [
                text("営業収益は過去最高を更新した一方、営業利益は対前年"),
                metric("▲12.2%"),
                text("。"),
              ],
            ],
          },
          {
            label: "増収要因",
            paragraphs: [],
            items: [
              [
                text("総合ICT事業："),
                metric("+2,494億円"),
                text("の増収で、増収を牽引した。"),
              ],
              [
                text("グローバル・ソリューション事業："),
                metric("+2,563億円"),
                text("の増収で、増収を牽引した。"),
              ],
              [
                text("為替：増収のうち"),
                metric("1,370億円"),
                text("の影響。"),
              ],
              [
                text(
                  "ドコモ：MNPのプラスを維持している。ARPUの改善により、モバイル通信サービス収入の改善基調が継続している。",
                ),
              ],
            ],
          },
          {
            label: "減益要因",
            paragraphs: [
              [
                text(
                  "減益の主因は、前年度に実施したデータセンターのREIT化に伴う一過性利益の反動減（",
                ),
                metric("約1,300億円"),
                text("）。"),
              ],
            ],
            items: [
              [
                text(
                  "セグメント別：減益はグローバル・ソリューション事業に集中した。総合ICT事業は増収・微増益。",
                ),
              ],
              [
                text(
                  "反動減を除いた場合：グローバル・ソリューション事業も増益で、グループ全体でも対前年増益・想定通りの進捗。",
                ),
              ],
            ],
          },
        ],
        source: currentSource,
        additionalSources: [currentConferenceSource],
      },
    },
    {
      id: "futureOutlook",
      label: "今後の予想スタンス",
      previous: {
        term: "previous",
        termLabel: "前期側",
        periodLabel: "前々期・2025年度通期決算",
        statement:
          "「対前年増収、EBITDA・営業利益増益、当期利益減益」。当初予想は営業収益15兆600億円、営業利益1兆7,100億円。過去最高を目指す計画。増収の範囲：営業収益は全セグメントで増収とする。中心は総合ICT事業やグローバル・ソリューション事業。減少の補完：ネットワーク収入の継続的な減少は、法人ビジネスと金融を中心としたスマートライフ事業の拡大で補う。前提：コスト上昇に対する値上げ・価格転嫁は計画に織り込んでいない。営業利益：増益を見込む。当期利益：支払利息の増加などにより減益になる。セグメント別：グローバル・ソリューション事業は事業成長による増益基調にある。ただし、前年度に実施したデータセンターのREIT化に伴う増益の反動で減益を見込む。",
        lead: [text("「対前年増収、EBITDA・営業利益増益、当期利益減益」"), text("。")],
        blocks: [
          {
            label: "予想サマリー",
            paragraphs: [
              [
                text("当初予想は営業収益"),
                metric("15兆600億円"),
                text("、営業利益"),
                metric("1兆7,100億円"),
                text("。"),
              ],
              [text("過去最高を目指す計画。")],
            ],
          },
          {
            label: "増収予想要因",
            paragraphs: [],
            items: [
              [
                text(
                  "増収の範囲：営業収益は全セグメントで増収とする。中心は総合ICT事業やグローバル・ソリューション事業。",
                ),
              ],
              [
                text(
                  "減少の補完：ネットワーク収入の継続的な減少は、法人ビジネスと金融を中心としたスマートライフ事業の拡大で補う。",
                ),
              ],
              [
                text(
                  "前提：コスト上昇に対する値上げ・価格転嫁は計画に織り込んでいない。",
                ),
              ],
            ],
          },
          {
            label: "増益・減益予想要因",
            paragraphs: [],
            items: [
              [
                text("営業利益：増益を見込む。"),
              ],
              [
                text("当期利益："),
                turn("支払利息の増加などにより減益"),
                text("になる。"),
              ],
              [
                text(
                  "セグメント別：グローバル・ソリューション事業は事業成長による増益基調にある。ただし、前年度に実施したデータセンターのREIT化に伴う",
                ),
                turn("増益の反動で減益"),
                text("を見込む。"),
              ],
            ],
          },
        ],
        source: previousOutlookSource,
        additionalSources: [previousOutlookConferenceSource],
        note: "2026年度第1四半期の資料には通期業績予想の記載がないため、前々期(2025年度通期決算)の資料を用いた。",
      },
      current: {
        term: "current",
        termLabel: "当期",
        periodLabel: "2026年度第2四半期",
        statement:
          "通期業績予想を上方修正。営業収益・営業利益を当初予想から各+200億円（営業収益15兆800億円、営業利益1兆7,300億円）。設備投資：+430億円増額。配当：年間配当予想は5.4円（16期連続増配の予定）。修正の範囲：「ドコモにおける好調な業績を反映し」、上方修正はドコモのみ。他のグループ会社は当初予想を据え置いた。織り込んだ要素：足元の販売の好調や、先日公表したモバイル料金の改定に伴うモバイル通信サービス収入の増を織り込んだ。修正の範囲：営業利益の上方修正もドコモのみ。設備投資：増額分も全額ドコモで、トラヒック増大に対応したモバイルネットワーク品質改善の確実な実行のため。増額は上方修正した利益を原資とする。",
        visualStatement:
          "通期業績予想を上方修正。営業収益・営業利益を当初予想から各+200億円(営業収益15兆800億円、営業利益1兆7,300億円)。設備投資も+430億円増額。年間配当予想は5.4円(16期連続増配の予定)。「ドコモにおける好調な業績を反映し」営業収益の上方修正はドコモのみで、他のグループ会社は当初予想を据え置いた。営業利益の上方修正もドコモのみ。設備投資の増額分も全額ドコモで、トラヒック増大に対応したモバイルネットワーク品質改善の確実な実行のためとしている。",
        lead: [text("通期業績予想を上方修正"), text("。")],
        blocks: [
          {
            label: "予想サマリー",
            paragraphs: [
              [
                text("営業収益・営業利益を当初予想から各"),
                metric("+200億円"),
                text("（営業収益"),
                metric("15兆800億円"),
                text("、営業利益"),
                metric("1兆7,300億円"),
                text("）。"),
              ],
            ],
            items: [
              [
                text("設備投資："),
                metric("+430億円"),
                text("増額。"),
              ],
              [
                text("配当：年間配当予想は"),
                metric("5.4円"),
                text("（"),
                turn("16期連続増配の予定"),
                text("）。"),
              ],
            ],
          },
          {
            label: "増収予想要因",
            paragraphs: [],
            items: [
              [
                text(
                  "修正の範囲：「ドコモにおける好調な業績を反映し」、上方修正はドコモのみ。他のグループ会社は当初予想を据え置いた。",
                ),
              ],
              [
                text(
                  "織り込んだ要素：足元の販売の好調や、先日公表したモバイル料金の改定に伴うモバイル通信サービス収入の増を織り込んだ。",
                ),
              ],
            ],
          },
          {
            label: "増益予想要因",
            paragraphs: [],
            items: [
              [
                text("修正の範囲：営業利益の上方修正もドコモのみ。"),
              ],
              [
                text(
                  "設備投資：増額分も全額ドコモで、トラヒック増大に対応したモバイルネットワーク品質改善の確実な実行のため。増額は上方修正した利益を原資とする。",
                ),
              ],
            ],
          },
        ],
        source: currentSource,
        additionalSources: [currentConferenceSource],
      },
    },
    {
      id: "topics",
      label: "注目トピック",
      previous: {
        term: "previous",
        termLabel: "前期",
        periodLabel: "2026年度第1四半期",
        statement:
          "令和8年熊本地震への対応(被災地の通信確保・復旧)。IOWNのグローバル展開(チリ銅鉱山での遠隔オペレーション実証、インドでの光電融合デバイス調査)。分散GPU実証環境「GPU over APN Testbed」の提供開始。NTTドコモ・フィナンシャルグループの事業開始。",
        lead: [],
        blocks: [
          {
            paragraphs: [],
            items: [
              [text("令和8年熊本地震への対応(被災地の通信確保・復旧)。")],
              [
                text(
                  "IOWNのグローバル展開(チリ銅鉱山での遠隔オペレーション実証、インドでの光電融合デバイス調査)。",
                ),
              ],
              [text("分散GPU実証環境「GPU over APN Testbed」の提供開始。")],
              [text("NTTドコモ・フィナンシャルグループの事業開始。")],
            ],
          },
        ],
        source: previousSource,
      },
      current: {
        term: "current",
        termLabel: "当期",
        periodLabel: "2026年度第2四半期",
        statement:
          "2027年1月からF1「マクラーレン・レーシング」とのパートナーシップを開始。GPUaaSやStarlink Directの国際ローミングなど中期経営戦略の進捗。金融事業の再編(「NTTドコモ・フィナンシャルグループ」体制への移行)。",
        lead: [],
        blocks: [
          {
            paragraphs: [],
            items: [
              [turn("2027年1月"), text("からF1「マクラーレン・レーシング」とのパートナーシップを開始。")],
              [text("GPUaaSやStarlink Directの国際ローミングなど中期経営戦略の進捗。")],
              [text("金融事業の再編(「NTTドコモ・フィナンシャルグループ」体制への移行)。")],
            ],
          },
        ],
        source: currentSource,
      },
    },
  ]);
