import { z } from "zod";

export const PRESENTATION_COMPARISON_SOURCE_URLS = {
  previous: "https://group.ntt/jp/ir/library/presentation/2026/260806.pdf",
  current: "https://group.ntt/jp/ir/library/presentation/2026/261104.pdf",
  previousOutlook: "https://group.ntt/jp/ir/library/presentation/2025/260508.pdf",
} as const;

const sourceRefSchema = z.object({
  label: z.string().min(1),
  url: z.url(),
  retrievedAt: z.literal("2026-11-26"),
});

const comparisonEntrySchema = z.object({
  term: z.enum(["previous", "current"]),
  termLabel: z.string().min(1),
  periodLabel: z.string().min(1),
  statement: z.string().min(1),
  source: sourceRefSchema,
  note: z.string().min(1).optional(),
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

export const presentationComparisonSchema = z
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
  });

export type SourceRef = z.infer<typeof sourceRefSchema>;
export type ComparisonEntry = z.infer<typeof comparisonEntrySchema>;
export type ComparisonViewpoint = z.infer<typeof comparisonViewpointSchema>;
export type PresentationComparison = z.infer<typeof presentationComparisonSchema>;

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
          "「対前年増収・増益」「営業収益は過去最高を更新」。営業収益は対前年+10.9%、営業利益は+4.9%で、全セグメントが増益。",
        source: previousSource,
      },
      current: {
        term: "current",
        termLabel: "当期",
        periodLabel: "2026年度第2四半期",
        statement:
          "「対前年増収・減益」。営業収益は過去最高を更新した一方、営業利益は対前年▲12.2%。減益の主因はグローバル・ソリューション事業の減益で、総合ICT事業は増収・微増益。増収は総合ICT事業(+2,494億円)とグローバル・ソリューション事業(+2,563億円)が牽引した一方、減益はグローバル・ソリューション事業に集中した。",
        source: currentSource,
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
          "「対前年増収、EBITDA・営業利益増益、当期利益減益」。当初予想は営業収益15兆600億円、営業利益1兆7,100億円。あわせて中期財務目標を見直し、EBITDA4兆円の達成時期を2027年度から2030年度へ後ろ倒し。見直しの背景として、成長分野(バリュー分野)は順調に利益拡大する一方、既存分野(コネクティビティ分野)は事業環境の変化により想定を下回っていることを挙げた。今後はバリュー分野でAIを軸に利益成長を加速し、コネクティビティ分野はAIネイティブなインフラ『AIOWN』への転換を進め、当面は通信事業の利益安定化によるキャッシュ創出力の保持を図る。中期財務目標はEBITDA4兆円・ROIC5.5%(いずれも2030年度、ROICは金融事業を除く)とし、配当は継続的な増配を基本方針とした。",
        source: previousOutlookSource,
        note: "2026年度第1四半期の資料には通期業績予想の記載がないため、前々期(2025年度通期決算)の資料を用いた。",
      },
      current: {
        term: "current",
        termLabel: "当期",
        periodLabel: "2026年度第2四半期",
        statement:
          "通期業績予想を上方修正。「ドコモにおける好調な業績を反映し」営業収益・営業利益を当初予想から各+200億円(営業収益15兆800億円、営業利益1兆7,300億円)。設備投資も+430億円増額。年間配当予想は5.4円(16期連続増配の予定)。上方修正はドコモのみで、他のグループ会社は当初予想を据え置いた。設備投資の増額分も全額ドコモで、トラヒック増大に対応したモバイルネットワーク品質改善の確実な実行のためとしている。",
        source: currentSource,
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
        source: previousSource,
      },
      current: {
        term: "current",
        termLabel: "当期",
        periodLabel: "2026年度第2四半期",
        statement:
          "2027年1月からF1「マクラーレン・レーシング」とのパートナーシップを開始。GPUaaSやStarlink Directの国際ローミングなど中期経営戦略の進捗。金融事業の再編(「NTTドコモ・フィナンシャルグループ」体制への移行)。",
        source: currentSource,
      },
    },
  ]);
