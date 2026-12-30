import { createPresentationComparisonSchema, type PresentationComparison } from "@/lib/data/presentation-comparison";
import type { Presentation } from "@/lib/data/schema";
import { newCompanySummaries } from "./new-company-summaries";

type Slug = "hitachi" | "nec" | "fujitsu";
const sourceUrls: Record<Slug, { deck: string; qa: string; publishedAt: string }> = {
  hitachi: { deck: "https://www.hitachi.com/content/dam/hitachi/global/ja_jp/press/files/2026/10/1028/2026_2Qpre.pdf", qa: "https://www.hitachi.com/content/dam/hitachi/global/ja_jp/press/files/2026/10/1028/1028_summary.pdf", publishedAt: "2026-10-28" },
  nec: { deck: "https://group.nec/assets/global/ja/about/ir/library/pdf/261028/261028-01.pdf", qa: "https://group.nec/assets/global/ja/about/ir/library/pdf/261028/261028-02.pdf", publishedAt: "2026-10-28" },
  fujitsu: { deck: "https://resources.global.fujitsu/prir/2026/10/2026Q2-Financial-Summary-ja.pdf", qa: "https://resources.global.fujitsu/prir/2026/10/2026Q2-Questions-and-Answers-ja.pdf", publishedAt: "2026-10-29" },
};

function schemaFor(slug: Slug) {
  const allowed = new Set([sourceUrls[slug].deck, sourceUrls[slug].qa]);
  return createPresentationComparisonSchema("2026-12-30").superRefine((viewpoints, ctx) => {
    viewpoints.forEach(({ current }, index) => {
      [current.source, ...(current.additionalSources ?? [])].forEach((source) => {
        if (!allowed.has(source.url)) ctx.addIssue({ code: "custom", message: "企業の資料ではありません", path: [index, "current", "source"] });
      });
    });
  });
}
export const newCompanyPresentationSchemas = { hitachi: schemaFor("hitachi"), nec: schemaFor("nec"), fujitsu: schemaFor("fujitsu") };

const material: Record<Slug, readonly [string, string, string, string]> = {
  hitachi: [
    "エナジーを中心に需要が続く一方、国内ITの個別案件には一過性の費用が生じた。",
    "説明会で会社は、国内の一部案件の損失は第2四半期に収束し、追加影響は見込んでいないと説明した。",
    "デジタル事業では、開発から運用までのサービスを統合する体制づくりが進んでいる。",
    "GlobalLogicとHitachi Digital Servicesの統合について、会社は顧客への一貫した提供とクロスセルを狙うと説明した。AI導入ではセキュリティ、ガバナンス、コストの管理が必要としている。",
  ],
  nec: [
    "CSGシステムズの新規連結が業績に寄与し、統合や事業再編に伴う費用も生じた。",
    "会社は質疑で、CSGの業績は5月から約5カ月分が上期に含まれ、統合費用と海外ネットワーク機器再販事業の再編費用が主な調整項目と説明した。",
    "国内ITの需要と海洋事業の収益性について、持続性が投資家の関心となった。",
    "会社は国内ITの第2四半期の減収を前年の公共特需の反動と事業移管によるものと説明した。海洋事業は好調だが、リスクが全て解消されたわけではないため慎重に見ている。",
  ],
  fujitsu: [
    "サービス事業の採算とハードウェア部材費の上昇が、当期業績を読むうえで重要となった。",
    "会社は質疑で、サービスの粗利率低下には複数の不採算案件と就業日数などの季節要因があると説明し、不採算案件への対策を進めているとした。",
    "メモリ価格の上昇に対する価格転嫁と、部材の確保が投資家の関心となった。",
    "会社は、過去に受注した案件では価格転嫁が難しく上期利益に影響した一方、新しい契約は価格転嫁可能な条件に変更していると説明した。部材調達難による機会損失も課題として挙げた。",
  ],
};

function makePresentation(slug: Slug): { presentation: Presentation; comparison: PresentationComparison<"2026-12-30"> } {
  const { deck, qa, publishedAt } = sourceUrls[slug];
  const period = newCompanySummaries.find(({ company }) => company.slug === slug)!.summary.period;
  const source = { label: "2026年度 第2四半期 決算説明資料", url: deck, retrievedAt: "2026-12-30" as const, docType: "決算説明資料" as const };
  const qaSource = { label: "2026年度 第2四半期 決算説明会の質疑応答", url: qa, retrievedAt: "2026-12-30" as const, docType: "その他" as const };
  const [lead1, detail1, lead2, detail2] = material[slug];
  const viewpoint = (id: "stanceOnResults" | "topics", label: string, lead: string, detail: string) => ({
    id, label,
    current: { term: "current" as const, termLabel: "当期" as const, periodLabel: period.label, statement: lead + detail,
      lead: [{ text: lead }], blocks: [{ label: "会社説明と質疑", paragraphs: [[{ text: detail }]] }], source, additionalSources: [qaSource] },
  });
  return {
    presentation: { id: `${slug}-fy2026-q2`, title: source.label, publishedAt, period, documentUrl: deck, summaryPoints: [], sources: [source, qaSource] },
    comparison: newCompanyPresentationSchemas[slug].parse([viewpoint("stanceOnResults", "決算スタンス", lead1, detail1), viewpoint("topics", "注目トピック", lead2, detail2)]),
  };
}
export const newCompanyPresentations: Record<Slug, { presentation: Presentation; comparison: PresentationComparison<"2026-12-30"> }> = {
  hitachi: makePresentation("hitachi"), nec: makePresentation("nec"), fujitsu: makePresentation("fujitsu"),
};
