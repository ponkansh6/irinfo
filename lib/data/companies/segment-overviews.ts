import type { SegmentOverview } from "@/lib/data/quarterly";
import type { SourceRef } from "@/lib/data/schema";

// 事業別利益グラフ（売上高10%以上・全7社20事業）の事業概要注釈。
// 最新構成期時点の概要で、過去の全四半期に同じ企業が含まれていたとは限らない。
// 一次資料（決算短信「セグメント情報」・有価証券報告書「事業の内容」等）で確認。取得日2026-12-30。
const q2 = "fy2026-q2";
const q2Label = "2026年度 第2四半期（中間期累計）";
const rakutenQ3 = "fy2026-q3";
const rakutenQ3Label = "2026年12月期 第3四半期（累計）";

const src = (label: string, url: string, docType: SourceRef["docType"] = "その他"): SourceRef => ({
  label, url, retrievedAt: "2026-12-30", docType,
});

const nttSources: readonly [SourceRef, SourceRef] = [
  src("NTT 2026年度第2四半期決算短信「(6)セグメント情報」10ページ", "https://group.ntt/jp/ir/library/results/2026/pdf/fy2026q2kessan1104.pdf", "決算短信"),
  src("NTT 有価証券報告書 第41期「3【事業の内容】」5ページ", "https://group.ntt/jp/ir/library/yuho/2025/pdf/41yuho.pdf"),
];
const rakutenSources: readonly [SourceRef, SourceRef] = [
  src("楽天 2026年12月期第3四半期決算短信「セグメントの概況」4〜5ページ", "https://corp.rakuten.co.jp/investors/assets/doc/documents/26Q3tanshin_J.pdf", "決算短信"),
  src("楽天 有価証券報告書 第29期「3【事業の内容】」5ページ", "https://corp.rakuten.co.jp/investors/assets/doc/documents/dai29_yuho.pdf"),
];
const kddiSources: readonly [SourceRef, SourceRef, SourceRef] = [
  src("KDDI 2027年3月期第2四半期決算短信「4.セグメント情報」15ページ", "https://www.kddi.com/content/dam/kddi-com/extlib/files/corporate/ir/library/presentation/2027/pdf/kddi_2027_2qc_QMvjv1.pdf", "決算短信"),
  src("KDDI 有価証券報告書 第42期「3【事業の内容】」「4【関係会社の状況】」6〜7ページ", "https://www.kddi.com/extlib/files/corporate/ir/library/yuka_shoken/pdf/yuho_2026_c1bt2n.pdf"),
  src("KDDI 中期経営戦略「Power-to-Connect 2028」新セグメント説明（2026年5月12日）", "https://www.kddi.com/extlib/files/corporate/ir/library/presentation/2026/pdf/kddi_260512_plan_pvHOPw.pdf", "決算説明資料"),
];
const softbankSources: readonly [SourceRef] = [
  src("ソフトバンク 2027年3月期第2四半期決算短信「セグメント区分について」2〜3ページ", "https://www.softbank.jp/corp/set/data/ir/documents/financial_reports/fy2026/pdf/sbkk_financial_report_20261109.pdf", "決算短信"),
];
const hitachiSources: readonly [SourceRef, SourceRef] = [
  src("日立 2027年3月期第2四半期決算短信「セグメント情報」6ページ", "https://www.hitachi.com/content/dam/hitachi/global/ja_jp/press/files/2026/10/1028/2026_2Q.pdf", "決算短信"),
  src("日立 有価証券報告書 第157期「3【事業の内容】」8〜10ページ", "https://disclosure2dl.edinet-fsa.go.jp/searchdocument/pdf/S100YGBO.pdf"),
];
const necItSources: readonly [SourceRef, SourceRef, SourceRef] = [
  src("NEC 2027年3月期第2四半期決算短信「3.セグメント情報(3)報告セグメントの変更等に関する事項」", "https://group.nec/assets/global/ja/about/ir/library/pdf/202610/2810-01-01.pdf", "決算短信"),
  src("NEC 半期報告書 第189期中「5.事業セグメント」22ページ", "https://group.nec/assets/global/ja/about/ir/library/securities/pdf/2026/2026189.pdf"),
  src("NEC 有価証券報告書 第188期「3【事業の内容】」5ページ", "https://group.nec/assets/global/ja/about/ir/library/securities/pdf/2025/2025188-04.pdf"),
];
const necSocialSources: readonly [SourceRef, SourceRef, SourceRef] = [
  src("NEC 半期報告書 第189期中「5.事業セグメント」22ページ", "https://group.nec/assets/global/ja/about/ir/library/securities/pdf/2026/2026189.pdf"),
  src("NEC 有価証券報告書 第188期「3【事業の内容】」5ページ", "https://group.nec/assets/global/ja/about/ir/library/securities/pdf/2025/2025188-04.pdf"),
  src("NEC「2030中期経営計画【社会インフラ事業領域】」2026年度社会インフラ事業体制（2026年6月1日）", "https://jpn.nec.com/ir/pdf/library/260601/social_infrastructure.pdf", "決算説明資料"),
];
const fujitsuSources: readonly [SourceRef, SourceRef] = [
  src("富士通 2027年3月期第2四半期決算短信「セグメント情報」7ページ", "https://resources.global.fujitsu/prir/2026/10/2026Q2-Financial-Results-ja.pdf", "決算短信"),
  src("富士通 有価証券報告書 第126期「3【事業の内容】」5ページ", "https://disclosure2dl.edinet-fsa.go.jp/searchdocument/pdf/S100YM3K.pdf"),
];

const companies = (...items: { name: string; role?: string }[]): SegmentOverview["members"] => ({
  kind: "companies", items,
});

export const segmentOverviews: Readonly<Record<string, SegmentOverview>> = {
  "ntt-segment-totalIct": {
    periodId: q2, periodLabel: q2Label,
    business: "個人向けに携帯電話・光ブロードバンドと金融・コンテンツ等のスマートライフサービスを提供し、法人向けには通信サービスやシステム開発・ソリューションを提供する。",
    members: companies(
      { name: "株式会社NTTドコモ", role: "移動通信・スマートライフ" },
      { name: "NTTドコモビジネス株式会社", role: "法人向けICTサービス・ソリューション、国際通信" },
      { name: "住信SBIネット銀行株式会社", role: "金融サービス" },
    ),
    sources: nttSources,
  },
  "ntt-segment-globalSolutions": {
    periodId: q2, periodLabel: q2Label,
    business: "世界各地の企業・公共機関向けに、コンサルティング、ITソリューション、システム・ソフトウェア開発、保守サポートとデータセンターを提供する。",
    members: companies(
      { name: "株式会社NTTデータ", role: "国内の統合ITソリューション・システム開発" },
      { name: "株式会社NTT DATA, Inc.", role: "海外事業の統括" },
      { name: "NTT Ltd.", role: "海外の法人向けITサービス・通信関連サービス" },
    ),
    sources: nttSources,
  },
  "ntt-segment-regionalCommunications": {
    periodId: q2, periodLabel: q2Label,
    business: "東日本・西日本の家庭や企業向けに、光回線サービス、法人向けサービスと固定電話を提供する地域通信事業。",
    members: companies(
      { name: "NTT東日本株式会社", role: "東日本地域の県内通信" },
      { name: "NTT西日本株式会社", role: "西日本地域の県内通信" },
    ),
    sources: nttSources,
  },
  "rakuten-segment-internetService": {
    periodId: rakutenQ3, periodLabel: rakutenQ3Label,
    business: "消費者と出店者向けに、ショッピングモール「楽天市場」等のEC、旅行予約「楽天トラベル」、キャッシュバックや電子書籍などのオンラインサービスと広告を提供する。",
    members: companies(
      { name: "楽天グループ株式会社", role: "楽天市場・楽天トラベル等の運営" },
      { name: "Ebates Inc.", role: "海外キャッシュバック" },
      { name: "Rakuten Kobo Inc.", role: "電子書籍" },
    ),
    sources: rakutenSources,
  },
  "rakuten-segment-fintech": {
    periodId: rakutenQ3, periodLabel: rakutenQ3Label,
    business: "個人を中心に、クレジットカード、インターネット銀行・証券、保険とキャッシュレス決済「楽天ペイ」などの金融サービスを提供する。",
    members: companies(
      { name: "楽天カード株式会社", role: "クレジットカード" },
      { name: "楽天銀行株式会社", role: "インターネット銀行" },
      { name: "楽天証券株式会社", role: "オンライン証券" },
    ),
    sources: rakutenSources,
  },
  "rakuten-segment-mobile": {
    periodId: rakutenQ3, periodLabel: rakutenQ3Label,
    business: "個人・法人向けに携帯通信サービス「楽天モバイル」と光回線「楽天ひかり」、電力「楽天でんき」を提供し、通信インフラ基盤の外販も行う。",
    members: companies(
      { name: "楽天モバイル株式会社", role: "移動通信・楽天ひかり・楽天でんき" },
      { name: "Rakuten Symphony Singapore Pte. Ltd.", role: "Open RAN通信インフラの販売" },
    ),
    sources: rakutenSources,
  },
  "kddi-segment-telecomCore": {
    periodId: q2, periodLabel: q2Label,
    business: "個人・法人向けに「au」「UQ mobile」「povo」の携帯通信、スマートフォン販売と光回線・ケーブルテレビなどの固定通信を提供する、通信の中核事業。",
    members: companies(
      { name: "KDDI株式会社", role: "au・UQ・povoの通信サービス本体" },
      { name: "沖縄セルラー電話株式会社", role: "沖縄のau携帯電話サービス" },
      { name: "JCOM株式会社", role: "ケーブルテレビ局の統括運営" },
    ),
    scopeNote: "2026年度からの新区分。有価証券報告書は旧区分表記のため、短信の新区分定義と有報の関係会社事業内容を突き合わせて特定しました。",
    sources: kddiSources,
  },
  "kddi-segment-personalGrowth": {
    periodId: q2, periodLabel: q2Label,
    business: "個人向けに通信以外の生活サービスとして、金融、電力などのエネルギー、端末修理・補償、会員サービス「Pontaパス」とコンビニ連携を提供する。",
    members: companies(
      { name: "auフィナンシャルホールディングス株式会社", role: "金融事業会社の持株会社" },
      { name: "auエネルギーホールディングス株式会社", role: "エネルギー事業" },
      { name: "株式会社ローソン", role: "コンビニエンスストア、持分法適用共同支配企業" },
    ),
    scopeNote: "2026年度からの新区分。有価証券報告書は旧区分表記のため、短信の新区分定義と有報の関係会社事業内容を突き合わせて特定しました。",
    sources: kddiSources,
  },
  "softbank-segment-consumer": {
    periodId: q2, periodLabel: q2Label,
    business: "個人向けに携帯通信とブロードバンド、携帯端末の販売を提供し、電力の売買・供給も行う。",
    members: companies(
      { name: "ソフトバンク株式会社", role: "モバイル・ブロードバンド本体" },
      { name: "Wireless City Planning株式会社", role: "モバイルサービス" },
      { name: "SBパワー株式会社", role: "電力の売買・供給" },
    ),
    sources: softbankSources,
  },
  "softbank-segment-enterprise": {
    periodId: q2, periodLabel: q2Label,
    business: "法人向けにモバイル・企業ネットワーク・固定電話の通信サービスと、IoT・データ活用、クラウド・セキュリティ・AIデータセンターなどのソリューションを提供する。",
    members: companies(
      { name: "ソフトバンク株式会社", role: "法人向け通信・クラウド・AIサービス本体" },
      { name: "SBエンジニアリング株式会社", role: "ソリューションサービス" },
      { name: "株式会社IDCフロンティア", role: "クラウド・データセンター" },
    ),
    sources: softbankSources,
  },
  "softbank-segment-distribution": {
    periodId: q2, periodLabel: q2Label,
    business: "法人向けにICT・クラウド・IoT関連の商材を卸し、個人向けにモバイル・PC周辺機器やソフトウェア、IoT製品を提供する流通事業。",
    members: companies(
      { name: "SB C&S株式会社", role: "ICT商材の提供・流通" },
    ),
    sources: softbankSources,
  },
  "softbank-segment-mediaEc": {
    periodId: q2, periodLabel: q2Label,
    business: "消費者向けに「LINE」「Yahoo! JAPAN」等のメディア・広告・検索と、「Yahoo!ショッピング」「ZOZOTOWN」等のEC、フードデリバリーなどのコマースサービスを提供する。",
    members: companies(
      { name: "LINEヤフー株式会社", role: "メディア・広告・EC" },
      { name: "アスクル株式会社", role: "EC" },
      { name: "株式会社ZOZO", role: "ファッションEC「ZOZOTOWN」" },
    ),
    sources: softbankSources,
  },
  "hitachi-segment-digital": {
    periodId: q2, periodLabel: q2Label,
    business: "企業・公共機関向けに、システム構築やクラウド・コンサルティングなどのデジタルソリューションと、ストレージ・サーバ、ソフトウェア、ATMを提供する。産業分野向けSIも2026年度からここに含まれる。",
    members: companies(
      { name: "株式会社日立ソリューションズ", role: "システムインテグレーション" },
      { name: "株式会社日立システムズ", role: "ITサービス" },
      { name: "GlobalLogic Worldwide Holdings", role: "デジタルエンジニアリング" },
    ),
    scopeNote: "2026年度期首に産業分野SI事業がコネクティブインダストリーズから移管された後の範囲です。",
    sources: hitachiSources,
  },
  "hitachi-segment-energy": {
    periodId: q2, periodLabel: q2Label,
    business: "電力会社など向けに、送配電網（パワーグリッド）の設備・システムと原子力発電関連の設備・サービスを提供する。",
    members: companies(
      { name: "Hitachi Energy", role: "パワーグリッド" },
      { name: "日立GEベルノバニュークリアエナジー株式会社", role: "原子力" },
    ),
    sources: hitachiSources,
  },
  "hitachi-segment-mobility": {
    periodId: q2, periodLabel: q2Label,
    business: "鉄道事業者向けに、車両や信号・運行管理などを含む鉄道システムを提供する。",
    members: companies(
      { name: "Hitachi Rail", role: "鉄道システム" },
    ),
    sources: hitachiSources,
  },
  "hitachi-segment-connective": {
    periodId: q2, periodLabel: q2Label,
    business: "製造業・ビル・家庭向けに、半導体製造装置や医用分析装置、産業用機器、エレベーター・エスカレーター、家電・空調などの製品と関連サービスを提供する。",
    members: companies(
      { name: "株式会社日立ハイテク", role: "計測分析システム" },
      { name: "株式会社日立ビルシステム", role: "エレベーター・エスカレーター" },
      { name: "日立グローバルライフソリューションズ株式会社", role: "家電・空調" },
    ),
    scopeNote: "産業分野SI事業が2026年度期首にデジタルシステム＆サービスへ移管された後の範囲です。",
    sources: hitachiSources,
  },
  "nec-segment-itServices": {
    periodId: q2, periodLabel: q2Label,
    business: "企業・官公庁・通信事業者向けに、システム構築やコンサルティング、保守、アウトソーシング・クラウド、システム機器とソフトウェアサービスを提供する。通信事業者向けソフトウェア（OSS・BSS）も2026年度からここに含まれる。",
    members: companies(
      { name: "NECソリューションイノベータ株式会社", role: "システムインテグレーション・ソフトウェア開発" },
      { name: "アビームコンサルティング株式会社", role: "コンサルティング" },
      { name: "Netcracker Technology Corporation", role: "通信事業者向けソフトウェア" },
    ),
    scopeNote: "2026年4月1日付で国内通信事業者向けITサービスとNetcrackerが社会インフラから移管された後の範囲です。対象期中に買収したCSG Systems International, Inc.も含まれます。",
    sources: necItSources,
  },
  "nec-segment-socialInfrastructure": {
    periodId: q2, periodLabel: q2Label,
    business: "政府機関や通信事業者向けに、航空宇宙・防衛、海洋システム（海底ケーブル等）、ネットワークインフラ領域のシステム機器・ソフトウェアと構築・保守を提供する。",
    members: {
      kind: "divisions",
      items: [
        { name: "日本電気株式会社の社会インフラ事業部門", role: "ネットワークソリューション事業部門、海洋システム事業部門、エアロスペース事業部門など" },
      ],
    },
    scopeNote: "国内通信事業者向けITサービスとNetcrackerが2026年4月1日付でITサービスへ移管された後の範囲で、NEC本体の事業部門主体です。",
    sources: necSocialSources,
  },
  "fujitsu-segment-services": {
    periodId: q2, periodLabel: q2Label,
    business: "企業・官公庁向けに、コンサルティング、クラウド、システム構築・近代化、ソフトウェア、データセンターやシステム運用などのITサービスを提供する。",
    members: companies(
      { name: "富士通株式会社", role: "サービス本体" },
      { name: "富士通Japan株式会社", role: "自治体・医療・教育・民需向けソリューション" },
      { name: "Ridgelinez株式会社", role: "コンサルティング" },
    ),
    sources: fujitsuSources,
  },
  "fujitsu-segment-hardware": {
    periodId: q2, periodLabel: q2Label,
    business: "企業や通信事業者向けに、サーバ・ストレージ・メインフレームなどのシステム製品と、携帯電話基地局・光伝送システムなどの通信インフラ製品、その保守を提供する。",
    members: companies(
      { name: "富士通株式会社", role: "ハードウェア本体" },
      { name: "エフサステクノロジーズ株式会社", role: "システムプロダクト" },
      { name: "1FINITY株式会社", role: "ネットワークプロダクト" },
    ),
    sources: fujitsuSources,
  },
};
