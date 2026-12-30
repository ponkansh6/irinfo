import {
  createPresentationComparisonSchema,
  structuredStatement,
  type ComparisonEntry,
  type PresentationComparison,
} from "@/lib/data/presentation-comparison";
import type { Presentation } from "@/lib/data/schema";
import { newCompanySummaries } from "./new-company-summaries";

type Slug = "hitachi" | "nec" | "fujitsu";
const sourceUrls: Record<Slug, { deck: string; qa: string; tanshin: string; publishedAt: string }> = {
  hitachi: { deck: "https://www.hitachi.com/content/dam/hitachi/global/ja_jp/press/files/2026/10/1028/2026_2Qpre.pdf", qa: "https://www.hitachi.com/content/dam/hitachi/global/ja_jp/press/files/2026/10/1028/1028_summary.pdf", tanshin: "https://www.hitachi.com/content/dam/hitachi/global/ja_jp/press/files/2026/10/1028/2026_2Q.pdf", publishedAt: "2026-10-28" },
  nec: { deck: "https://group.nec/assets/global/ja/about/ir/library/pdf/261028/261028-01.pdf", qa: "https://group.nec/assets/global/ja/about/ir/library/pdf/261028/261028-02.pdf", tanshin: "https://group.nec/assets/global/ja/about/ir/library/pdf/202610/2810-01-01.pdf", publishedAt: "2026-10-28" },
  fujitsu: { deck: "https://resources.global.fujitsu/prir/2026/10/2026Q2-Financial-Summary-ja.pdf", qa: "https://resources.global.fujitsu/prir/2026/10/2026Q2-Questions-and-Answers-ja.pdf", tanshin: "https://resources.global.fujitsu/prir/2026/10/2026Q2-Financial-Results-ja.pdf", publishedAt: "2026-10-29" },
};

function schemaFor(slug: Slug) {
  const allowed = new Set([sourceUrls[slug].deck, sourceUrls[slug].qa, sourceUrls[slug].tanshin]);
  return createPresentationComparisonSchema("2026-12-30").superRefine((viewpoints, ctx) => {
    viewpoints.forEach(({ current }, index) => {
      [current.source, ...(current.additionalSources ?? [])].forEach((source) => {
        if (!allowed.has(source.url)) ctx.addIssue({ code: "custom", message: "企業の資料ではありません", path: [index, "current", "source"] });
      });
    });
  });
}
export const newCompanyPresentationSchemas = { hitachi: schemaFor("hitachi"), nec: schemaFor("nec"), fujitsu: schemaFor("fujitsu") };

type ViewpointInput = Pick<ComparisonEntry<"2026-12-30">, "lead" | "blocks" | "note"> & {
  /** 質疑応答を根拠に使った観点だけ true。 */
  useQa?: boolean;
  /** 短信を根拠に使った観点だけ true。 */
  useTanshin?: boolean;
};
const text = (value: string) => [{ text: value }];
const block = (label: string, ...paragraphs: string[]) => ({
  label,
  paragraphs: paragraphs.map((paragraph) => text(paragraph)),
});

const material: Record<Slug, { stanceOnResults: ViewpointInput; topics: ViewpointInput }> = {
  hitachi: {
    stanceOnResults: {
      useQa: true,
      useTanshin: true,
      lead: text("上期は売上収益と調整後営業利益が大きく伸びましたが、親会社帰属利益は前年の空調合弁売却に伴う利益と配当金の反動で減少しました。事業面ではエナジーの受注残の実行が成長を支える一方、国内ITでは一部の案件で費用が膨らみました。"),
      blocks: [
        block("前年の空調合弁売却益と受取配当金の反動",
          "調整後営業利益は事業の採算を示す指標で、その他の収益・費用や金融収益・費用はその外側にあります。会社の説明では、前年上期には空調合弁会社の株式売却益と、それに先立つ受取配当金が計上されており、今期はその反動と為替差損益の悪化が、調整後営業利益の増加を上回りました。",
          "第2四半期単独では売却影響を除くと帰属利益は前年を上回ると会社は説明していますが、その影響額の内訳は開示されていません。"),
        block("エナジーの需要を支える要因",
          "欧州の大型HVDCプロジェクトやデータセンター関連、送電機器の需要で受注が大きく伸び、受注残が積み上がっています。会社は、受注残の売上転換と生産能力の増強、生産効率の向上、受注残の収益性改善が増収増益につながったと説明します。",
          "データセンター関連の今期受注は平均して来年度の売上に寄与する見込みで、大型プロジェクトのコスト増加や工期遅延、インフレ、地政学リスクは引き続き管理対象とされています。"),
        block("国内ITの個別案件",
          "国内ITは金融・社会分野のAX／モダナイゼーション需要が堅調です。会社は、第2四半期に一部の国内プロジェクトでロスコストが発生してデジタルシステム＆サービスの利益を押し下げたものの、第2四半期で事態は収束し、追加的な影響はないと見込んでいると説明します。",
          "対象案件や費用発生の原因は開示されていないため、国内IT全体の採算悪化とは読めません。"),
      ],
    },
    topics: {
      useQa: true,
      lead: text("海外ITではGlobalLogicとHitachi Digital Servicesを統合したHitachi Digitalが、開発から運用までを一体で提供する体制づくりを進めています。AIの本格導入に伴うセキュリティ・ガバナンス・コストの管理も、会社が顧客支援の柱に据えています。"),
      blocks: [
        block("開発と運用の一体化",
          "GlobalLogicは製品・アプリ・データエンジニアリング、Hitachi Digital ServicesはエンタープライズプラットフォームやIT・クラウド運用に強みを持ちます。会社は、統合によりインフラからアプリまでを網羅して開発から運用・変革まで一貫提供でき、ベンダー集約を求める顧客ニーズに応えられると説明します。",
          "他セクターと協働するシナジー売上は上期に伸びましたが、GlobalLogic単体の成長は限定的で今年度は構造改革を進める段階であり、二桁成長は経営側の期待にとどまります。"),
        block("AI導入の管理",
          "AI活用が試行から本格導入へ進む局面では、安全性やガバナンス、費用の管理が導入の条件になります。会社は、自社の産業領域でのAI導入で構築したAIエージェントレジストリやOT・IT双方のセキュリティプロトコル、サイバーCoEと現場密着型のFDEの連携を顧客支援に活かすと説明します。",
          "SI事業の生産性向上は2025年度末で約10%を達成したとされますが、その先の目標やセキュリティ需要の規模はまだ定量的に示されていません。"),
      ],
    },
  },
  nec: {
    stanceOnResults: {
      useQa: true,
      useTanshin: true,
      lead: text("CSGシステムズの新規連結と既存事業の増益でNon-GAAP営業利益は大きく伸びた一方、統合・再編費用が営業利益の伸びを抑えました。帰属利益は税費用の減少もあって営業利益以上に伸びています。"),
      blocks: [
        block("CSGの連結範囲",
          "2026年5月に米国CSGシステムズ他46社を連結し、上期には約5か月分が含まれます。売上813億円・Non-GAAP営業利益約160億円が新規連結の実績で、既存事業だけでもプロフォーマで増収増益です。",
          "取得原価の配分は暫定であり、第2四半期単独の寄与額は開示されていません。新規連結の寄与を既存事業の成長と混同しないことが必要です。"),
        block("統合費用と事業再編",
          "Non-GAAP営業利益と営業利益の差が前年同期より大きく広がりました。NetcrackerとCSGの統合費用約90億円と、海外ネットワーク機器再販事業の再編費用約140億円が主に第2四半期に計上され、本源的事業の指標であるNon-GAAPでは調整項目として除かれます。",
          "下期に大きな追加費用のリスクは特にないとしていますが、統合コストの今後の額は示されていません。なお帰属利益の伸びを押し上げた税費用減少の理由は、会社資料で確認できませんでした。"),
      ],
    },
    topics: {
      useQa: true,
      lead: text("国内ITは第2四半期に一時的な減収要因が重なりましたが受注は堅調で、海洋事業は上期に大きく改善したものの会社は下期を慎重に見ています。"),
      blocks: [
        block("国内ITの需要",
          "国内IT売上は上期では微増ですが、第2四半期単独では前年をわずかに下回りました。前年のパブリック領域の特需の反動が約200億円、PC・UCなどの事業移管が約60億円の減収要因で、受注のモメンタムは維持されていると会社は説明します。",
          "特需の剥落は下期も続き第4四半期の方が大きい見通しで、どこまで埋められるかは注視中としています。第2四半期単独の回答を上期全体に拡張できません。"),
        block("海洋事業の採算",
          "海洋システムは大幅増収と前年度の一過性費用の剥落で上期に黒字化し、社内計画も上回りました。通期予想は上期実績とほぼ同水準にとどまり、会社は全てのリスクが解消されたわけではないとして下期を慎重に見ています。",
          "リスクの具体的内容は示されていないため、リスクが解消したとは断定できません。"),
      ],
    },
  },
  fujitsu: {
    stanceOnResults: {
      useQa: true,
      useTanshin: true,
      lead: text("上期はサービスが増収・増益だった一方、ハードウェアの部材高騰、ユビキタスの反動減、先端技術投資により調整後営業利益は減益となりました。帰属利益の大幅減は前年同期の新光電気・ゼネラル売却益の反動が中心で、調整後中間利益はほぼ横ばいです。"),
      blocks: [
        block("前年の売却益の反動",
          "調整前の営業利益は増えましたが、親会社帰属利益は大幅に減りました。前年同期は新光電気工業の売却益を非継続事業に、富士通ゼネラルの売却益を持分法投資利益に計上しており、当上期はその反動が帰属利益を押し下げました。",
          "一過性損益を除いた調整後中間利益はほぼ横ばいで、継続事業と非継続事業を分けて読む必要があります。"),
        block("サービス案件の採算",
          "第2四半期単独でサービスの粗利率を押し下げた要因の約半分が不採算案件でした。国内パブリックの複数小規模案件と海外の比較的大きな案件で損失が出ており、商談初期の仕様調整不足と検知の抜け漏れが背景と会社は説明します。",
          "対策はアシュアランス部隊のパトロールによる管理で、第3四半期以降の新規発生抑制は会社の見通しであり、実現済みではありません。"),
        block("就業日数と季節性",
          "第2四半期は営業日数が前年同期比で1日少なく、対応できる工数と売上が減りました。就業日数1日の利益影響は約20億円とされ、ミドルウェア商談の時期と定額保守コストの集中を含めた季節性要因全体は約50億円です。",
          "その反動は第4四半期に発生する計画で、第3四半期は平準化する見通しとされています。案件管理上の問題と暦要因は分けて読む必要があります。"),
      ],
    },
    topics: {
      useQa: true,
      lead: text("メモリ価格の上昇を販売価格に反映できるかは、受注時の契約条件によって異なります。価格条件が改善しても、部材そのものを確保できなければ販売機会を失うリスクが残ります。"),
      blocks: [
        block("メモリ価格と契約条件",
          "上期のサーバー売上の大半は価格高騰前に受注した案件で、未転嫁の影響が残りました。2026年度以降の契約は部材価格高騰分を転嫁可能な条件に変更され、下期は旧契約の比率が大きく低下する見込みと会社は説明します。",
          "ただし「転嫁可能」は全件で転嫁が完了したことを意味しません。"),
        block("部材確保と販売機会",
          "需要は強い一方で、部材の調達難が続いています。会社は機会損失を防ぐためメモリ・CPU等を先回りして確保し、戦略在庫を積み増していると説明します。",
          "実際の機会損失額は開示されておらず、供給制約が解消したとは言えません。価格の問題と供給量の問題は分けて見る必要があります。"),
      ],
    },
  },
};

function makePresentation(slug: Slug): { presentation: Presentation; comparison: PresentationComparison<"2026-12-30"> } {
  const { deck, qa, tanshin, publishedAt } = sourceUrls[slug];
  const period = newCompanySummaries.find(({ company }) => company.slug === slug)!.summary.period;
  const source = { label: "2026年度 第2四半期 決算説明資料", url: deck, retrievedAt: "2026-12-30" as const, docType: "決算説明資料" as const };
  const qaSource = { label: "2026年度 第2四半期 決算説明会の質疑応答", url: qa, retrievedAt: "2026-12-30" as const, docType: "その他" as const };
  const tanshinSource = { label: "2027年3月期 第2四半期決算短信", url: tanshin, retrievedAt: "2026-12-30" as const, docType: "決算短信" as const };
  const viewpoint = (id: "stanceOnResults" | "topics", label: string, input: ViewpointInput) => {
    const { useQa, useTanshin, ...entry } = input;
    return {
      id, label,
      current: {
        term: "current" as const, termLabel: "当期" as const, periodLabel: period.label,
        statement: structuredStatement(entry), ...entry, source,
        additionalSources: [...(useQa ? [qaSource] : []), ...(useTanshin ? [tanshinSource] : [])],
      },
    };
  };
  return {
    presentation: { id: `${slug}-fy2026-q2`, title: source.label, publishedAt, period, documentUrl: deck, summaryPoints: [], sources: [source, qaSource, tanshinSource] },
    comparison: newCompanyPresentationSchemas[slug].parse([
      viewpoint("stanceOnResults", "決算スタンス", material[slug].stanceOnResults),
      viewpoint("topics", "注目トピック", material[slug].topics),
    ]),
  };
}
export const newCompanyPresentations: Record<Slug, { presentation: Presentation; comparison: PresentationComparison<"2026-12-30"> }> = {
  hitachi: makePresentation("hitachi"), nec: makePresentation("nec"), fujitsu: makePresentation("fujitsu"),
};
