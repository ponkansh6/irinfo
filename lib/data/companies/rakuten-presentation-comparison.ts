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

const prevDeck: SourceRef<"2026-11-29"> = source(
  "2026年12月期 第2四半期決算説明資料",
  RAKUTEN_PRESENTATION_COMPARISON_SOURCE_URLS.previous,
);

const prevTranscript: SourceRef<"2026-11-29"> = {
  label: "2026年12月期 第2四半期決算説明会トランスクリプト",
  url: RAKUTEN_PRESENTATION_COMPARISON_SOURCE_URLS.previousTranscript,
  retrievedAt: RETRIEVED_AT,
  docType: "その他",
};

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

const prevResults = source(
  "2026年12月期 第2四半期決算短信（IFRS連結損益計算書）",
  RAKUTEN_PRESENTATION_COMPARISON_SOURCE_URLS.previousResults,
  "決算短信",
);

const curResults = source(
  "2026年12月期 第3四半期決算短信（IFRS連結損益計算書）",
  RAKUTEN_PRESENTATION_COMPARISON_SOURCE_URLS.currentResults,
  "決算短信",
);

const text = (value: string) => ({ text: value });
const metric = (value: string) => ({ text: value, emphasis: "metric" as const });

export const rakutenPresentationComparison: PresentationComparison<"2026-11-29"> =
  rakutenPresentationComparisonSchema.parse([
    {
      id: "stanceOnResults",
      label: "決算に対する会社スタンス",
      previous: {
        term: "previous",
        termLabel: "前期",
        periodLabel: "2026年12月期 第2四半期",
        statement:
          "全セグメント増収で、売上収益はQ2として過去最高。売上収益は対前年+11.6%、Non-GAAP営業利益は+109.6%、IFRS営業利益は+126.9%。全セグメントが増収。親会社の所有者に帰属する四半期利益は単独四半期で黒字化した。フィンテック：売上収益+27.0%と全セグメントで最も伸び、増収を牽引した。楽天カード：ショッピング取扱高が7.1兆円（+9.4%）に拡大した。インターネットサービス：国内EC流通総額は+5.3%。トラベル事業がレジャー需要を取り込んだ。モバイル：契約回線数の増加で売上収益+8.3%。フィンテック：Non-GAAP営業利益+60.1%。楽天証券は四半期営業利益が過去最高を記録した。インターネットサービス：Non-GAAP営業利益+68.6%。コアビジネスの成長と成長投資ビジネスの収益性改善が寄与した。モバイル：Non-GAAP営業損失は331億円と前年から41億円改善した。各事業のコストコントロールの奏功も増益に寄与した。連結IFRS営業利益は8,834百万円から20,046百万円へ11,212百万円増加。上のセグメント別要因は会社説明のNon-GAAP指標であり、連結IFRSとの差は決算短信の数値からの比較。親会社の所有者に帰属する四半期利益は前年の50,964百万円の損失から当期7,707百万円の利益に転じ、58,671百万円改善。以下は決算短信の数値から計算したIFRS増減ブリッジで、会社が直接示した因果説明ではない。説明会でCFOは、税金関連取引により税金費用がマイナスとなり、約1兆円の繰越欠損金が将来の課税所得を相殺しうると説明した。この税効果はQ2の黒字化を押し上げた一方、親会社帰属利益の黒字化は翌期の目標とされており、継続的な事業利益の改善とは分けて見る必要がある。営業利益+11,212百万円、金融収益▲734百万円、金融費用+5,157百万円、持分法投資損益+5,281百万円、法人所得税費用+46,345百万円、非支配持分に帰属する損益▲8,590百万円。合計+58,671百万円。",
        lead: [text("全セグメント増収で、売上収益はQ2として過去最高"), text("。")],
        blocks: [
          {
            label: "全体の推移",
            paragraphs: [
              [
                text("売上収益は対前年"),
                metric("+11.6%"),
                text("、Non-GAAP営業利益は"),
                metric("+109.6%"),
                text("、IFRS営業利益は"),
                metric("+126.9%"),
                text("。"),
              ],
              [text("全セグメントが増収。親会社の所有者に帰属する四半期利益は単独四半期で黒字化した。")],
            ],
          },
          {
            label: "増収要因",
            paragraphs: [],
            items: [
              [text("フィンテック：売上収益"), metric("+27.0%"), text("と全セグメントで最も伸び、増収を牽引した。")],
              [text("楽天カード：ショッピング取扱高が"), metric("7.1兆円"), text("（"), metric("+9.4%"), text("）に拡大した。")],
              [text("インターネットサービス：国内EC流通総額は"), metric("+5.3%"), text("。トラベル事業がレジャー需要を取り込んだ。")],
              [text("モバイル：契約回線数の増加で売上収益"), metric("+8.3%"), text("。")],
            ],
          },
          {
            label: "営業増益要因",
            paragraphs: [],
            items: [
              [text("フィンテック：Non-GAAP営業利益"), metric("+60.1%"), text("。楽天証券は四半期営業利益が過去最高を記録した。")],
              [text("インターネットサービス：Non-GAAP営業利益"), metric("+68.6%"), text("。コアビジネスの成長と成長投資ビジネスの収益性改善が寄与した。")],
              [text("モバイル：Non-GAAP営業損失は"), metric("331億円"), text("と前年から"), metric("41億円"), text("改善した。各事業のコストコントロールの奏功も増益に寄与した。")],
              [text("連結IFRS営業利益は8,834百万円から20,046百万円へ"), metric("11,212百万円増加"), text("。上のセグメント別要因は会社説明のNon-GAAP指標であり、連結IFRSとの差は決算短信の数値からの比較。")],
            ],
            profitAnalysis: {
              role: "operating", metric: "operatingProfit", direction: "increase", accountingBasis: "IFRS",
              evidence: ["companyAssertion", "calculatedBridge"],
              period: { basis: "quarter", previous: "2025年4月1日から6月30日", current: "2026年4月1日から6月30日" },
              state: "available", comparison: { previousValue: 8834, currentValue: 20046, change: 11212, unit: "百万円" },
              source: prevResults,
            },
          },
          {
            label: "帰属利益増益要因",
            paragraphs: [],
            items: [
              [text("親会社の所有者に帰属する四半期利益は前年の"), metric("50,964百万円の損失"), text("から当期"), metric("7,707百万円の利益"), text("に転じ、"), metric("58,671百万円改善"), text("。以下は決算短信の数値から計算したIFRS増減ブリッジで、会社が直接示した因果説明ではない。")],
              [text("説明会でCFOは、税金関連取引により税金費用がマイナスとなり、約1兆円の繰越欠損金が将来の課税所得を相殺しうると説明した。この税効果はQ2の黒字化を押し上げた一方、親会社帰属利益の黒字化は翌期の目標とされており、継続的な事業利益の改善とは分けて見る必要がある。")],
              [text("営業利益"), metric("+11,212百万円"), text("、金融収益"), metric("▲734百万円"), text("、金融費用"), metric("+5,157百万円"), text("、持分法投資損益"), metric("+5,281百万円"), text("、法人所得税費用"), metric("+46,345百万円"), text("、非支配持分に帰属する損益"), metric("▲8,590百万円"), text("。合計"), metric("+58,671百万円"), text("。")],
            ],
            profitAnalysis: {
              role: "attributable", metric: "profitAttributableToOwners", direction: "lossToProfit", accountingBasis: "IFRS",
              evidence: ["calculatedBridge"],
              period: { basis: "quarter", previous: "2025年4月1日から6月30日", current: "2026年4月1日から6月30日" },
              state: "available", comparison: { previousValue: -50964, currentValue: 7707, change: 58671, unit: "百万円" },
              bridge: [
                { label: "営業利益", change: 11212 }, { label: "金融収益", change: -734 },
                { label: "金融費用", change: 5157 }, { label: "持分法投資損益", change: 5281 },
                { label: "法人所得税費用", change: 46345 }, { label: "非支配持分に帰属する損益", change: -8590 },
              ],
              source: prevResults,
            },
          },
        ],
        source: prevDeck,
        additionalSources: [prevTranscript],
      },
      current: {
        term: "current",
        termLabel: "当期",
        periodLabel: "2026年12月期 第3四半期",
        statement:
          "売上収益は第3四半期として過去最高、Non-GAAP営業利益はMNO開始後の過去最高。売上収益は対前年+10.9%、EBITDAは1,235億円で第3四半期として過去最高。Non-GAAP営業利益は486億円（+25.9%）、IFRS営業利益は395億円（+396.3%）。インターネットサービスは、ふるさと納税駆け込み需要の反動と投資事業の一部株式の評価損で減益となった。フィンテック：売上収益+22.1%と増収を牽引した。モバイル：契約回線数の増加で売上収益+18.3%。楽天モバイルの売上収益は+17.1%。インターネットサービス：ふるさと納税を除く国内EC流通総額は+9.0%と好調に推移した。フィンテック：Non-GAAP営業利益は680億円（+23.7%）。モバイル：Non-GAAP営業損失は287億円と前年から100億円改善した。インターネットサービス：投資事業を除くNon-GAAP営業利益は+20.1%と増益基調。連結IFRS営業利益は7,956百万円から39,484百万円へ31,528百万円増加。上のセグメント別要因は会社説明のNon-GAAP指標であり、連結IFRSとの差は決算短信の数値からの比較。親会社の所有者に帰属する四半期損失は26,859百万円から62,697百万円へ35,838百万円拡大。以下は決算短信の数値から計算したIFRS増減ブリッジで、会社が直接示した因果説明ではない。説明会の質疑応答では、フィンテック事業再編によりカード・証券の資金調達をグループ内に取り込み、外部への利払いを抑える方針が示された。楽天銀行の持分比率72.35%に応じて効果がグループ損益に反映されるとの説明である。これは今後の利益構造に関する見通しであり、当四半期の損失拡大を直接説明する要因ではない。営業利益+31,528百万円、金融収益▲25,408百万円、金融費用▲15,305百万円、持分法投資損益+1,780百万円、法人所得税費用▲28,648百万円、非支配持分に帰属する損益+215百万円。合計▲35,838百万円。",
        lead: [text("売上収益は第3四半期として過去最高、Non-GAAP営業利益はMNO開始後の過去最高"), text("。")],
        blocks: [
          {
            label: "全体の推移",
            paragraphs: [
              [
                text("売上収益は対前年"),
                metric("+10.9%"),
                text("、EBITDAは"),
                metric("1,235億円"),
                text("で第3四半期として過去最高。"),
              ],
              [
                text("Non-GAAP営業利益は"),
                metric("486億円"),
                text("（"),
                metric("+25.9%"),
                text("）、IFRS営業利益は"),
                metric("395億円"),
                text("（"),
                metric("+396.3%"),
                text("）。"),
              ],
              [text("インターネットサービスは、ふるさと納税駆け込み需要の反動と投資事業の一部株式の評価損で減益となった。")],
            ],
          },
          {
            label: "増収要因",
            paragraphs: [],
            items: [
              [text("フィンテック：売上収益"), metric("+22.1%"), text("と増収を牽引した。")],
              [text("モバイル：契約回線数の増加で売上収益"), metric("+18.3%"), text("。楽天モバイルの売上収益は"), metric("+17.1%"), text("。")],
              [text("インターネットサービス：ふるさと納税を除く国内EC流通総額は"), metric("+9.0%"), text("と好調に推移した。")],
            ],
          },
          {
            label: "営業増益要因",
            paragraphs: [],
            items: [
              [text("フィンテック：Non-GAAP営業利益は"), metric("680億円"), text("（"), metric("+23.7%"), text("）。")],
              [text("モバイル：Non-GAAP営業損失は"), metric("287億円"), text("と前年から"), metric("100億円"), text("改善した。")],
              [text("インターネットサービス：投資事業を除くNon-GAAP営業利益は"), metric("+20.1%"), text("と増益基調。")],
              [text("連結IFRS営業利益は7,956百万円から39,484百万円へ"), metric("31,528百万円増加"), text("。上のセグメント別要因は会社説明のNon-GAAP指標であり、連結IFRSとの差は決算短信の数値からの比較。")],
            ],
            profitAnalysis: {
              role: "operating", metric: "operatingProfit", direction: "increase", accountingBasis: "IFRS",
              evidence: ["companyAssertion", "calculatedBridge"],
              period: { basis: "quarter", previous: "2025年7月1日から9月30日", current: "2026年7月1日から9月30日" },
              state: "available", comparison: { previousValue: 7956, currentValue: 39484, change: 31528, unit: "百万円" },
              source: curResults,
            },
          },
          {
            label: "帰属利益減益要因",
            paragraphs: [],
            items: [
              [text("親会社の所有者に帰属する四半期損失は26,859百万円から62,697百万円へ"), metric("35,838百万円拡大"), text("。以下は決算短信の数値から計算したIFRS増減ブリッジで、会社が直接示した因果説明ではない。")],
              [text("説明会の質疑応答では、フィンテック事業再編によりカード・証券の資金調達をグループ内に取り込み、外部への利払いを抑える方針が示された。楽天銀行の持分比率72.35%に応じて効果がグループ損益に反映されるとの説明である。これは今後の利益構造に関する見通しであり、当四半期の損失拡大を直接説明する要因ではない。")],
              [text("営業利益"), metric("+31,528百万円"), text("、金融収益"), metric("▲25,408百万円"), text("、金融費用"), metric("▲15,305百万円"), text("、持分法投資損益"), metric("+1,780百万円"), text("、法人所得税費用"), metric("▲28,648百万円"), text("、非支配持分に帰属する損益"), metric("+215百万円"), text("。合計"), metric("▲35,838百万円"), text("。")],
            ],
            profitAnalysis: {
              role: "attributable", metric: "profitAttributableToOwners", direction: "lossWidened", accountingBasis: "IFRS",
              evidence: ["calculatedBridge"],
              period: { basis: "quarter", previous: "2025年7月1日から9月30日", current: "2026年7月1日から9月30日" },
              state: "available", comparison: { previousValue: -26859, currentValue: -62697, change: -35838, unit: "百万円" },
              bridge: [
                { label: "営業利益", change: 31528 }, { label: "金融収益", change: -25408 },
                { label: "金融費用", change: -15305 }, { label: "持分法投資損益", change: 1780 },
                { label: "法人所得税費用", change: -28648 }, { label: "非支配持分に帰属する損益", change: 215 },
              ],
              source: curResults,
            },
          },
        ],
        source: curDeck,
        additionalSources: [curTranscript],
      },
    },
    {
      id: "futureOutlook",
      label: "今後の予想スタンス",
      previous: {
        term: "previous",
        termLabel: "前期",
        periodLabel: "2026年12月期 第2四半期",
        statement:
          "「税引前利益と四半期利益の通期黒字化を目指す」新ガイダンスを示した。連結業績予想の定量ガイダンスは開示していない。税引前利益と四半期利益について、2026年12月期の通期黒字化を目指す新ガイダンスを示した。親会社の所有者に帰属する当期利益の黒字化は来期の目標と位置づけた。モバイル：回線数の持続的な拡大とARPUの上昇が増収を支える。フィンテック：顧客基盤と取扱高の拡大が継続している。インターネットサービス：国内ECとトラベル事業の成長施策を継続する。増益側：モバイルの損失改善とフィンテックの増益が続く。財務側：2026年の社債償還は全額資金手当て済み。2026年5月に保有有価証券の売却により約2,000億円を調達した。留意点：親会社の所有者に帰属する当期利益は当期の黒字化目標には含まれず、来期の目標とされた。",
        lead: [text("「税引前利益と四半期利益の通期黒字化を目指す」新ガイダンスを示した"), text("。")],
        blocks: [
          {
            label: "予想サマリー",
            paragraphs: [
              [text("連結業績予想の定量ガイダンスは開示していない。")],
              [text("税引前利益と四半期利益について、2026年12月期の通期黒字化を目指す新ガイダンスを示した。親会社の所有者に帰属する当期利益の黒字化は来期の目標と位置づけた。")],
            ],
          },
          {
            label: "増収予想要因",
            paragraphs: [],
            items: [
              [text("モバイル：回線数の持続的な拡大とARPUの上昇が増収を支える。")],
              [text("フィンテック：顧客基盤と取扱高の拡大が継続している。")],
              [text("インターネットサービス：国内ECとトラベル事業の成長施策を継続する。")],
            ],
          },
          {
            label: "増益・減益予想要因",
            paragraphs: [],
            items: [
              [text("増益側：モバイルの損失改善とフィンテックの増益が続く。")],
              [text("財務側：2026年の社債償還は全額資金手当て済み。2026年5月に保有有価証券の売却により"), metric("約2,000億円"), text("を調達した。")],
              [text("留意点：親会社の所有者に帰属する当期利益は当期の黒字化目標には含まれず、来期の目標とされた。")],
            ],
          },
        ],
        source: prevDeck,
        additionalSources: [prevTranscript],
        note: "楽天グループは連結業績予想の定量ガイダンスを開示していないため、2026年12月期第2四半期決算説明会で示された税引前利益・四半期利益の通期黒字化ガイダンスを用いた。",
      },
      current: {
        term: "current",
        termLabel: "当期",
        periodLabel: "2026年12月期 第3四半期",
        statement:
          "業績予想は開示しない方針を維持した。来期の財務見通しと復配は未定とした。財務方針・戦略は維持し、純有利子負債/EBITDA倍率と連結自己資本比率の目標達成に向け、収益性改善と有利子負債残高の削減を図る。モバイル：店舗を中心にユーザー数を大幅に加速させたい考えを示した。エコシステム：グループとのシナジーを一層強化し、二桁台の成長を続ける考えを示した。方針：成長と財務のバランスを取り、従前どおりの投資方針を進める。損益分岐点：AIやデータを活用して損益分岐点をさらに下げ、ユーザー数を高める。プレマーケティングキャッシュフローでは、EBITDAが1,200億円の水準まで回復した。フィンテック再編：金融費用の圧縮とクロスセルの効果が、連結業績に反映される見込みを示した。",
        lead: [text("業績予想は開示しない方針を維持した"), text("。")],
        blocks: [
          {
            label: "予想サマリー",
            paragraphs: [
              [text("来期の財務見通しと復配は未定とした。")],
              [text("財務方針・戦略は維持し、純有利子負債/EBITDA倍率と連結自己資本比率の目標達成に向け、収益性改善と有利子負債残高の削減を図る。")],
            ],
          },
          {
            label: "増収予想要因",
            paragraphs: [],
            items: [
              [text("モバイル：店舗を中心にユーザー数を大幅に加速させたい考えを示した。")],
              [text("エコシステム：グループとのシナジーを一層強化し、二桁台の成長を続ける考えを示した。")],
            ],
          },
          {
            label: "増益予想要因",
            paragraphs: [],
            items: [
              [text("方針：成長と財務のバランスを取り、従前どおりの投資方針を進める。")],
              [text("損益分岐点：AIやデータを活用して損益分岐点をさらに下げ、ユーザー数を高める。")],
              [text("プレマーケティングキャッシュフローでは、EBITDAが"), metric("1,200億円"), text("の水準まで回復した。")],
              [text("フィンテック再編：金融費用の圧縮とクロスセルの効果が、連結業績に反映される見込みを示した。")],
            ],
          },
        ],
        source: curDeck,
        additionalSources: [curTranscript],
      },
    },
    {
      id: "topics",
      label: "注目トピック",
      previous: {
        term: "previous",
        termLabel: "前期",
        periodLabel: "2026年12月期 第2四半期",
        statement:
          "KDDIとのローミングは、現契約の期限後もルーラル地域を中心に継続し、カバー済みエリアから順次縮小する方針を示した。総務省の低軌道衛星インフラ整備事業（J-LEO、約1,500億円規模）に採択された。AI店長など、経済圏をAIでエンハンスする取り組みを示した。",
        lead: [],
        blocks: [
          {
            paragraphs: [
              [text("KDDIとのローミングは、現契約の期限後もルーラル地域を中心に継続し、カバー済みエリアから順次縮小する方針を示した。")],
            ],
          },
          {
            paragraphs: [
              [text("総務省の低軌道衛星インフラ整備事業（J-LEO、"), metric("約1,500億円規模"), text("）に採択された。")],
            ],
          },
          {
            paragraphs: [
              [text("AI店長など、経済圏をAIでエンハンスする取り組みを示した。")],
            ],
          },
        ],
        source: prevTranscript,
      },
      current: {
        term: "current",
        termLabel: "当期",
        periodLabel: "2026年12月期 第3四半期",
        statement:
          "フィンテック再編が10月1日に完了し、金融費用の圧縮とクロスセルを狙いとした。ローミング縮小の影響は限定的で、自社回線のデータ通信量は縮小前を100として96を上回った。リテール債を発行し、資金調達の多様化を進めた。購入者には楽天モバイルのSIMを1年間無料で提供する特典を付けた。セキュリティは三段防御を中核とする考えを示した。",
        lead: [],
        blocks: [
          {
            paragraphs: [
              [text("フィンテック再編が"), metric("10月1日"), text("に完了し、金融費用の圧縮とクロスセルを狙いとした。")],
            ],
          },
          {
            paragraphs: [
              [text("ローミング縮小の影響は限定的で、自社回線のデータ通信量は縮小前を100として"), metric("96"), text("を上回った。")],
            ],
          },
          {
            paragraphs: [
              [text("リテール債を発行し、資金調達の多様化を進めた。購入者には楽天モバイルのSIMを1年間無料で提供する特典を付けた。セキュリティは三段防御を中核とする考えを示した。")],
            ],
          },
        ],
        source: curTranscript,
      },
    },
  ]);
