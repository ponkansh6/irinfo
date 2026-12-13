import {
  kddiPresentationComparisonSchema,
  KDDI_PRESENTATION_COMPARISON_SOURCE_URLS,
  type PresentationComparison,
  type SourceRef,
} from "@/lib/data/presentation-comparison";

const RETRIEVED_AT = "2026-12-13";

const curDeck: SourceRef<"2026-12-13"> = {
  label: "2027年3月期 第2四半期 決算説明資料",
  url: KDDI_PRESENTATION_COMPARISON_SOURCE_URLS.current,
  retrievedAt: RETRIEVED_AT,
  docType: "決算説明資料",
};

const curQa: SourceRef<"2026-12-13"> = {
  label: "2027年3月期 第2四半期 決算説明会質疑応答",
  url: KDDI_PRESENTATION_COMPARISON_SOURCE_URLS.currentQa,
  retrievedAt: RETRIEVED_AT,
  docType: "その他",
};

const curKessan: SourceRef<"2026-12-13"> = {
  label: "2027年3月期 第2四半期（中間期）決算短信〔IFRS〕（連結）",
  url: "https://www.kddi.com/content/dam/kddi-com/extlib/files/corporate/ir/library/presentation/2027/pdf/kddi_2027_2qc_QMvjv1.pdf",
  retrievedAt: RETRIEVED_AT,
  docType: "決算短信",
};

const text = (value: string) => ({ text: value });

const stanceOnResultsLead =
  "調整後営業利益は二桁増益で期初計画を上回って進捗した一方、IFRS営業利益は減損損失の計上でほぼ横ばいにとどまった。";

const stanceOnResultsBlocks = [
  {
    label: "テレコムコアの増益が牽引",
    paragraphs: [
      "モバイル通信収入のオーガニック成長にコスト構造変革の効果が加わり、テレコムコアの調整後営業利益が増益の大半を占めた。解約率の低下によるID増、ブランドミックス改善、上位プラン契約数の増加が通信収入を支えている。",
    ],
  },
  {
    label: "グロース領域の明暗",
    paragraphs: [
      "ビジネスグロースはAIインテグレーションとコネクティビティDCを中心に高成長だった。パーソナルグロースはデバイス関連が増益を牽引したが、金融は評価損影響等、エネルギーは電力需要減と期ずれで減益だった。",
    ],
  },
  {
    label: "調整後利益とIFRS利益の差",
    paragraphs: [
      "イーオンホールディングスとmenuに係るのれん等の減損損失を計上したため、IFRS営業利益の伸びは調整後営業利益より小さくなった。会社は調整対象がノンキャッシュ中心であり、将来のキャッシュ創出力は順調に成長していると説明している。",
    ],
  },
];

const topicsLead =
  "質疑応答では、上期の計画上振れを下期にどう使うかと、楽天ローミング収入の顕在化が論点になった。";

const topicsBlocks = [
  {
    label: "上振れ分の下期投下",
    paragraphs: [
      "上期は計画を300億円超上回ったが、うち100億円程度は技術コストの下期への期ずれである。会社は上振れ分を中期成長に向けた先行投資と外部環境変化への対応に充てる考えで、下期は減益の計画を置いていると説明した。",
    ],
  },
  {
    label: "楽天ローミング収入",
    paragraphs: [
      "楽天ローミングに係る収入は2027年3月期下期以降に顕在化する見込みで、会社はこれを収益構造の安定化や成長への先行投資に活用する方針を示した。",
    ],
  },
  {
    label: "ガバナンスと再発防止",
    paragraphs: [
      "架空循環取引による過年度訂正を受け、グループガバナンス強化の取組みが進められている。12月に改善状況報告書の提出が予定されており、事業ポートフォリオ見直しや派遣役員の在り方見直しも今後の課題として挙げられた。",
    ],
  },
];

export const kddiPresentationComparison: PresentationComparison<"2026-12-13"> =
  kddiPresentationComparisonSchema.parse([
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
        additionalSources: [curQa, curKessan],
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
        additionalSources: [curQa, curKessan],
      },
    },
  ]);
