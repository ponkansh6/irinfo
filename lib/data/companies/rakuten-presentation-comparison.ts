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
const q2AttributableLanding = [
  text("税効果：税金費用がマイナス"), metric("267億円"), text("となり、連結利益は"), metric("272億円"), text("。非支配持分に帰属する利益を除いた親会社帰属利益は"), metric("77億円"), text("の黒字。営業利益"), metric("200億円"), text("の大半は金融損益の赤字"), metric("194億円"), text("で相殺され、税引前利益は"), metric("5億円の小幅黒字"), text("にとどまった。"),
];

const q2AttributableDrivers = [
  text("前年差：親会社帰属利益の改善"), metric("587億円"), text("のうち、法人所得税費用の改善が"), metric("463億円"), text("（約8割）を占めた。説明会でCFOは、税費用がマイナスとなった背景に税金関連取引を挙げ、親会社帰属利益の通期黒字化は翌期の目標だと説明した。"),
];

const q3AttributableBridge = [
  [
    text("金融損益：営業利益"), metric("395億円"), text("のほぼ全額が、金融損益の赤字"), metric("376億円"), text("と持分法損失"), metric("6億円"), text("で相殺され、税引前利益は"), metric("13億円の小幅黒字"), text("にとどまった。"),
  ],
  [
    text("税負担：税金費用"), metric("488億円"), text("で連結損失"), metric("475億円"), text("となり、非支配持分に帰属する利益"), metric("152億円"), text("を除くと、親会社帰属損失は"), metric("627億円"), text("となった。"),
  ],
];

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
          "全セグメントが増収となり、売上収益はQ2として過去最高を更新した。売上収益は対前年+11.6%、Non-GAAP営業利益は+109.6%、IFRS営業利益は+126.9%。全セグメントが増収。親会社の所有者に帰属する四半期利益は単独四半期で黒字化した。フィンテック：売上収益+27.0%と全セグメントで最も伸び、増収を牽引した。楽天カード：ショッピング取扱高が7.1兆円（+9.4%）に拡大した。インターネットサービス：国内EC流通総額は前年同期比+5.3%となり、トラベル事業もレジャー需要を取り込んだ。モバイル：契約回線数の増加を背景に、売上収益は前年同期比+8.3%となった。フィンテック：Non-GAAP営業利益は前年同期比+60.1%。楽天証券の四半期営業利益は過去最高となった。インターネットサービス：Non-GAAP営業利益は前年同期比+68.6%。コアビジネスの成長に加え、成長投資ビジネスの収益性改善が寄与した。モバイル：Non-GAAP営業損失は331億円で、前年から41億円縮小した。各事業のコストコントロールも増益に寄与した。なお、事業別の営業利益は会社説明に基づくNon-GAAP指標である。税効果：税金費用がマイナス267億円となり、連結利益は272億円。非支配持分に帰属する利益を除いた親会社帰属利益は77億円の黒字。営業利益200億円の大半は金融損益の赤字194億円で相殺され、税引前利益は5億円の小幅黒字にとどまった。前年差：親会社帰属利益の改善587億円のうち、法人所得税費用の改善が463億円（約8割）を占めた。説明会でCFOは、税費用がマイナスとなった背景に税金関連取引を挙げ、親会社帰属利益の通期黒字化は翌期の目標だと説明した。",
        lead: [text("全セグメントが増収となり、売上収益はQ2として過去最高を更新した。")],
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
              [text("インターネットサービス：国内EC流通総額は前年同期比"), metric("+5.3%"), text("となり、トラベル事業もレジャー需要を取り込んだ。")],
              [text("モバイル：契約回線数の増加を背景に、売上収益は前年同期比"), metric("+8.3%"), text("となった。")],
            ],
          },
          {
            label: "営業増益要因",
            paragraphs: [],
            items: [
              [text("フィンテック：Non-GAAP営業利益は前年同期比"), metric("+60.1%"), text("。楽天証券の四半期営業利益は過去最高となった。")],
              [text("インターネットサービス：Non-GAAP営業利益は前年同期比"), metric("+68.6%"), text("。コアビジネスの成長に加え、成長投資ビジネスの収益性改善が寄与した。")],
              [text("モバイル：Non-GAAP営業損失は"), metric("331億円"), text("で、前年から"), metric("41億円"), text("縮小した。各事業のコストコントロールも増益に寄与した。")],
              [text("なお、事業別の営業利益は会社説明に基づくNon-GAAP指標である。")],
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
            items: [q2AttributableLanding, q2AttributableDrivers],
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
          "営業利益は前年同期から大きく伸びたが、金融損益と税負担の影響で親会社帰属損失は627億円となった。売上収益は対前年+10.9%、EBITDAは1,235億円。売上収益とEBITDAはいずれも第3四半期として過去最高となった。Non-GAAP営業利益はMNO開始後の過去最高を記録した。Non-GAAP営業利益は486億円（+25.9%）、IFRS営業利益は395億円（+396.3%）。インターネットサービスは、ふるさと納税駆け込み需要の反動と投資事業の一部株式の評価損で減益となった。フィンテック：売上収益+22.1%と増収を牽引した。モバイル：契約回線数の増加を背景に、売上収益は前年同期比+18.3%となった。楽天モバイルの売上収益も前年同期比+17.1%増加した。インターネットサービス：ふるさと納税を除く国内EC流通総額は前年同期比+9.0%と堅調に推移した。フィンテック：Non-GAAP営業利益は680億円で、前年同期比+23.7%となった。モバイル：Non-GAAP営業損失は287億円となり、前年から100億円縮小した。インターネットサービス：投資事業を除くNon-GAAP営業利益は前年同期比+20.1%で、増益基調が続いた。なお、事業別の営業利益は会社説明に基づくNon-GAAP指標である。金融損益：営業利益395億円のほぼ全額が、金融損益の赤字376億円と持分法損失6億円で相殺され、税引前利益は13億円の小幅黒字にとどまった。税負担：税金費用488億円で連結損失475億円となり、非支配持分に帰属する利益152億円を除くと、親会社帰属損失は627億円となった。",
        lead: [text("営業利益は前年同期から大きく伸びたが、金融損益と税負担の影響で親会社帰属損失は"), metric("627億円"), text("となった。")],
        blocks: [
          {
            label: "全体の推移",
            paragraphs: [
              [
                text("売上収益は対前年"),
                metric("+10.9%"),
                text("、EBITDAは"),
                metric("1,235億円"),
                text("。売上収益とEBITDAはいずれも第3四半期として過去最高となった。"),
              ],
              [text("Non-GAAP営業利益はMNO開始後の過去最高を記録した。")],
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
              [text("モバイル：契約回線数の増加を背景に、売上収益は前年同期比"), metric("+18.3%"), text("となった。楽天モバイルの売上収益も前年同期比"), metric("+17.1%"), text("増加した。")],
              [text("インターネットサービス：ふるさと納税を除く国内EC流通総額は前年同期比"), metric("+9.0%"), text("と堅調に推移した。")],
            ],
          },
          {
            label: "営業増益要因",
            paragraphs: [],
            items: [
              [text("フィンテック：Non-GAAP営業利益は"), metric("680億円"), text("で、前年同期比"), metric("+23.7%"), text("となった。")],
              [text("モバイル：Non-GAAP営業損失は"), metric("287億円"), text("となり、前年から"), metric("100億円"), text("縮小した。")],
              [text("インターネットサービス：投資事業を除くNon-GAAP営業利益は前年同期比"), metric("+20.1%"), text("で、増益基調が続いた。")],
              [text("なお、事業別の営業利益は会社説明に基づくNon-GAAP指標である。")],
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
            items: q3AttributableBridge,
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
          "税引前利益と四半期利益の通期黒字化を目指す新ガイダンスを示した。連結業績予想の定量ガイダンスは開示せず、税引前利益と四半期利益の2026年12月期通期黒字化を目指す方針を示した。親会社の所有者に帰属する当期利益の黒字化は来期の目標とした。モバイル：回線数の持続的な拡大とARPUの上昇が増収を支える。フィンテック：顧客基盤と取扱高の拡大が継続している。インターネットサービス：国内ECとトラベル事業の成長施策を継続する。増益側：モバイルの損失改善とフィンテックの増益が続く。財務側：2026年の社債償還は全額資金手当て済み。2026年5月に保有有価証券の売却により約2,000億円を調達した。留意点：親会社の所有者に帰属する当期利益は当期の黒字化目標には含まれず、来期の目標とされた。",
        lead: [text("税引前利益と四半期利益の通期黒字化を目指す新ガイダンスを示した。")],
        blocks: [
          {
            label: "予想サマリー",
            paragraphs: [
              [text("連結業績予想の定量ガイダンスは開示せず、税引前利益と四半期利益の2026年12月期通期黒字化を目指す方針を示した。親会社の所有者に帰属する当期利益の黒字化は来期の目標とした。")],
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
          "業績予想は開示しない方針を維持した。来期の財務見通しと復配は未定とした。財務方針・戦略は維持し、純有利子負債/EBITDA倍率と連結自己資本比率の目標達成に向け、収益性改善と有利子負債残高の削減を図る。モバイル：店舗を中心にユーザー数の拡大を大幅に加速させる考えを示した。エコシステム：グループとのシナジーを一層強化し、二桁台の成長を続ける考えを示した。方針：成長と財務のバランスを取り、従前どおりの投資方針を進める。損益分岐点：AIやデータを活用して損益分岐点をさらに下げ、ユーザー数を高める。プレマーケティングキャッシュフローでは、EBITDAが1,200億円の水準まで回復した。フィンテック再編：金融費用の圧縮とクロスセルの効果が、連結業績に反映される見込みを示した。",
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
              [text("モバイル：店舗を中心にユーザー数の拡大を大幅に加速させる考えを示した。")],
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
          "KDDIとのローミングは、現契約の期限後もルーラル地域を中心に継続し、カバー済みエリアから順次縮小する方針を示した。総務省の低軌道衛星インフラ整備事業（J-LEO、約1,500億円規模）に採択された。AI店長など、AIを活用して楽天経済圏のサービスを強化する取り組みを示した。",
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
              [text("AI店長など、AIを活用して楽天経済圏のサービスを強化する取り組みを示した。")],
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
          "フィンテック再編が10月1日に完了し、金融費用の圧縮とクロスセルを狙いとした。ローミング縮小の影響は限定的で、自社回線のデータ通信量は縮小前を100として96を上回った。リテール債：資金調達の多様化を目的に発行し、購入者には楽天モバイルのSIMを1年間無料で提供する特典を付けた。セキュリティ：三段防御を中核とする考えを示した。",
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
              [text("リテール債：資金調達の多様化を目的に発行し、購入者には楽天モバイルのSIMを1年間無料で提供する特典を付けた。")],
              [text("セキュリティ：三段防御を中核とする考えを示した。")],
            ],
          },
        ],
        source: curTranscript,
      },
    },
  ]);
