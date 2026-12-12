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

const text = (value: string) => ({ text: value });

const stanceOnResultsParagraphs = [
  "インターネットサービスでは、ふるさと納税の駆け込み需要の反動に加え、投資事業の一部株式評価損が重しとなった。一方、ふるさと納税を除く国内EC流通は堅調に推移した。",
];

const topicsParagraphs = [
  "会社は、他社回線の利用範囲を縮小した後も自社回線の通信量への影響は限定的だったと説明した。",
  "リテール債を資金調達手段の多様化を目的に発行し、購入者向けに楽天モバイルのSIMを1年間無料で提供する特典を設けた。",
];

export const rakutenPresentationComparison: PresentationComparison<"2026-11-29"> = rakutenPresentationComparisonSchema.parse([
  {
    id: "stanceOnResults",
    label: "決算に対する会社スタンス",
    current: {
      term: "current",
      termLabel: "当期",
      periodLabel: "2026年12月期 第3四半期",
      statement: stanceOnResultsParagraphs.join(""),
      blocks: [
        {
          label: "インターネットサービスの動向",
          paragraphs: stanceOnResultsParagraphs.map((paragraph) => [text(paragraph)]),
        },
      ],
      source: curDeck,
      additionalSources: [curTranscript],
    },
  },
  {
    id: "topics",
    label: "注目トピック",
    current: {
      term: "current",
      termLabel: "当期",
      periodLabel: "2026年12月期 第3四半期",
      statement: topicsParagraphs.join(""),
      blocks: [
        {
          paragraphs: topicsParagraphs.map((paragraph) => [text(paragraph)]),
        },
      ],
      source: curTranscript,
    },
  },
]);
