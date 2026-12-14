import {
  softbankPresentationComparisonSchema,
  SOFTBANK_PRESENTATION_COMPARISON_SOURCE_URLS,
  type PresentationComparison,
  type SourceRef,
} from "@/lib/data/presentation-comparison";

const RETRIEVED_AT = "2026-12-14";

const curDeck: SourceRef<"2026-12-14"> = {
  label: "2027年3月期 第2四半期 決算説明資料",
  url: SOFTBANK_PRESENTATION_COMPARISON_SOURCE_URLS.current,
  retrievedAt: RETRIEVED_AT,
  docType: "決算説明資料",
};

const curKessan: SourceRef<"2026-12-14"> = {
  label: "2027年3月期 第2四半期（中間期）決算短信〔IFRS〕（連結）",
  url: "https://www.softbank.jp/corp/set/data/ir/documents/financial_reports/fy2026/pdf/sbkk_financial_report_20261109.pdf",
  retrievedAt: RETRIEVED_AT,
  docType: "決算短信",
};

const text = (value: string) => ({ text: value });

const stanceOnResultsLead =
  "売上高・営業利益・親会社の所有者に帰属する中間利益はいずれも中間期として過去最高となり、全報告セグメントで増収となった。";

const stanceOnResultsBlocks = [
  {
    label: "全セグメント増収、利益は事業で明暗",
    paragraphs: [
      "コンシューマは料金改定によるモバイル売上増と物販等売上の伸長で増収だったが、端末仕入原価やでんきの原価、販売促進費の増加でセグメント利益は減益となった。エンタープライズはAI計算基盤の売上増加、ファイナンスは決済取扱高の増加で増益し、ディストリビューションも法人向けICT関連商材の伸長で増収となった。",
    ],
  },
  {
    label: "メディア・ECは一過性要因の剥落と計上",
    paragraphs: [
      "メディア・ECは前年同期に計上された企業結合に伴う再測定による利益が剥落した一方、当期はLINE MAN CORPORATION PTE. LTD.の子会社化に伴う段階取得に係る差益44,377百万円を計上した。",
    ],
  },
  {
    label: "純利益は税金費用の増加で減益",
    paragraphs: [
      "純利益は営業利益の増加やEnergy Global, LPの優先持分に係る売却益の計上があった一方、法人所得税の増加で減益となった。前年同期にPayPayにおける繰延税金資産の回収可能性見直しで税金費用が減少した反動が大きい。非支配持分への配分が減ったため、親会社帰属利益は増益となった。",
    ],
  },
];

const topicsLead =
  "好調な業績を背景に2027年3月期の連結業績予想が上方修正され、エンタープライズの売上内訳区分も見直された。";

const topicsBlocks = [
  {
    label: "通期予想の上方修正",
    paragraphs: [
      "2027年3月期の連結業績予想は売上高7,900,000百万円、営業利益1,160,000百万円、親会社の所有者に帰属する当期利益610,000百万円へ上方修正された。",
    ],
  },
  {
    label: "エンタープライズ内訳の変更",
    paragraphs: [
      "2027年3月期第1四半期からエンタープライズ事業の売上高内訳の管理区分が「モバイル・固定・ソリューション等」から「通信・ソリューション・クラウド・AI」に変更された。報告セグメント5区分自体は変わっていない。",
    ],
  },
  {
    label: "調整後EBITDAとFCFの定義",
    paragraphs: [
      "調整後EBITDAは前年同期比10.3%増の1,065,200百万円となった。会社公表のフリー・キャッシュ・フローは営業CFに投資CFを加算する定義で、本ページの設備投資控除FCFとは異なる。",
    ],
  },
];

export const softbankPresentationComparison: PresentationComparison<"2026-12-14"> =
  softbankPresentationComparisonSchema.parse([
    {
      id: "stanceOnResults",
      label: "決算スタンス",
      current: {
        term: "current",
        termLabel: "当期",
        periodLabel: "2027年3月期 第2四半期（中間期）",
        statement: stanceOnResultsLead + stanceOnResultsBlocks.flatMap((block) => block.paragraphs).join(""),
        lead: [text(stanceOnResultsLead)],
        blocks: stanceOnResultsBlocks.map((block) => ({
          label: block.label,
          paragraphs: block.paragraphs.map((paragraph) => [text(paragraph)]),
        })),
        source: curDeck,
        additionalSources: [curKessan],
      },
    },
    {
      id: "topics",
      label: "注目トピック",
      current: {
        term: "current",
        termLabel: "当期",
        periodLabel: "2027年3月期 第2四半期（中間期）",
        statement: topicsLead + topicsBlocks.flatMap((block) => block.paragraphs).join(""),
        lead: [text(topicsLead)],
        blocks: topicsBlocks.map((block) => ({
          label: block.label,
          paragraphs: block.paragraphs.map((paragraph) => [text(paragraph)]),
        })),
        source: curDeck,
        additionalSources: [curKessan],
      },
    },
  ]);
