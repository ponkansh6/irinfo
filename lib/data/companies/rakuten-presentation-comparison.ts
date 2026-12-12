import {
  rakutenPresentationComparisonSchema,
  RAKUTEN_PRESENTATION_COMPARISON_SOURCE_URLS,
  type PresentationComparison,
  type SourceRef,
} from "@/lib/data/presentation-comparison";

const RETRIEVED_AT = "2026-11-29";

function source(
  label: string,
  url: string,
  docType: SourceRef["docType"] = "決算説明資料",
): SourceRef<"2026-11-29"> {
  return { label, url, retrievedAt: RETRIEVED_AT, docType };
}

const curDeck: SourceRef<"2026-11-29"> = source(
  "2026年12月期 第3四半期決算説明資料",
  RAKUTEN_PRESENTATION_COMPARISON_SOURCE_URLS.current,
);

const curTranscript: SourceRef<"2026-11-29"> = {
  label: "2026年12月期 第3四半期決算説明会トランスクリプト",
  url: RAKUTEN_PRESENTATION_COMPARISON_SOURCE_URLS.currentTranscript,
  retrievedAt: RETRIEVED_AT,
  docType: "その他",
};

const curResults: SourceRef<"2026-11-29" | "2026-12-12"> = {
  label: "2026年12月期 第3四半期決算短信",
  url: "https://corp.rakuten.co.jp/investors/assets/doc/documents/26Q3tanshin_J.pdf",
  retrievedAt: "2026-12-12",
  docType: "決算短信",
};

const text = (value: string) => ({ text: value });

const stanceOnResultsLead =
  "フィンテックの増益とモバイルの赤字縮小がグループの営業段階の改善を支えたが、金融費用などが残り、親会社株主に帰属する損益は赤字だった。";

const stanceOnResultsBlocks = [
  {
    label: "フィンテックの利益成長",
    paragraphs: [
      "カード利用の拡大に加え、銀行の運用資産増加と金利上昇、証券の顧客基盤拡大などが各サービスの収益を押し上げた。フィンテックはモバイルの損失を補う主要な利益源となっている。",
    ],
  },
  {
    label: "モバイルの採算改善",
    paragraphs: [
      "回線数とオプションサービスの顧客単価が伸び、事業損失は縮小した。質疑応答で経営陣は、新規顧客獲得費用を除いたキャッシュ創出力を強調した一方、黒字化時期や契約数の目標は競争環境を理由に示さなかった。",
    ],
  },
  {
    label: "営業改善と最終損益の隔たり",
    paragraphs: [
      "前年に計上したネットスーパー事業などの減損損失の反動も、営業利益の改善に寄与した。一方、金融費用や法人所得税費用、非支配株主に帰属する利益があり、営業段階の改善は親会社株主に帰属する最終損益の黒字化には至っていない。",
    ],
  },
];

const topicsLead =
  "質疑応答では、モバイルの自社回線への移行状況に加え、成長投資と債務削減の優先順位、金融再編の効果が問われた。";

const topicsBlocks = [
  {
    label: "ローミング縮小後も自社回線で支えられるか",
    paragraphs: [
      "他社回線の利用は終了ではなく、準備が整った地域から段階的に縮小している。経営陣は縮小後の自社回線の通信量が従来水準に近づいたと説明したが、残る地域ではローミングを継続し、今後も自社ネットワークの比率を高める方針を示した。",
    ],
  },
  {
    label: "成長投資と債務削減をどう両立するか",
    paragraphs: [
      "投資家からは、負債負担の軽減とモバイルの顧客獲得投資をどう両立するかが問われた。経営陣は従来の投資方針を維持しつつ両者のバランスを取ると回答したが、具体的な投資調整の基準や黒字化時期は明らかにしていない。",
    ],
  },
  {
    label: "金融再編で金利流出を抑えられるか",
    paragraphs: [
      "カードや証券事業の外部借入をグループ内の資金で支え、金利の外部流出を抑えることと、各サービス間の相互送客を進めることが再編の目的と説明された。再編による利益改善額は開示されていない。",
    ],
  },
  {
    label: "リテール債で調達と顧客接点を広げられるか",
    paragraphs: [
      "個人投資家向け社債は調達手段の多様化を目的に発行され、楽天モバイルのSIMを1年間無料で提供する特典も設けた。会社は資金調達に加えて、購入者との接点やグループサービスの利用拡大につなげる狙いを説明している。",
    ],
  },
];

export const rakutenPresentationComparison: PresentationComparison<"2026-11-29"> = rakutenPresentationComparisonSchema.parse([
  {
    id: "stanceOnResults",
    label: "決算に対する会社スタンス",
    current: {
      term: "current",
      termLabel: "当期",
      periodLabel: "2026年12月期 第3四半期",
      statement: stanceOnResultsLead + stanceOnResultsBlocks.flatMap((block) => block.paragraphs).join(""),
      lead: [text(stanceOnResultsLead)],
      blocks: stanceOnResultsBlocks.map((block) => ({
        label: block.label,
        paragraphs: block.paragraphs.map((paragraph) => [text(paragraph)]),
      })),
      source: curDeck,
      additionalSources: [curTranscript, curResults],
    },
  },
  {
    id: "topics",
    label: "注目トピック",
    current: {
      term: "current",
      termLabel: "当期",
      periodLabel: "2026年12月期 第3四半期",
      statement: topicsLead + topicsBlocks.flatMap((block) => block.paragraphs).join(""),
      lead: [text(topicsLead)],
      blocks: topicsBlocks.map((block) => ({
        label: block.label,
        paragraphs: block.paragraphs.map((paragraph) => [text(paragraph)]),
      })),
      source: curTranscript,
      additionalSources: [curDeck, curResults],
    },
  },
]);
