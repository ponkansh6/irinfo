import type { Company, EarningsSummary, FinancialMetric, Presentation, SourceRef } from "@/lib/data/schema";

export const RETRIEVED_AT = "2026-11-29";
export const KESSAN_BASE_URL = "https://corp.rakuten.co.jp/investors/assets/doc/documents/";
export const OFFICIAL_IR_URL = "https://corp.rakuten.co.jp/investors/";

function source(label: string, url: string, docType: SourceRef["docType"]): SourceRef {
  return { label, url, retrievedAt: RETRIEVED_AT, docType };
}

export const rakutenCompany: Company = {
  slug: "rakuten",
  name: "楽天グループ株式会社",
  ticker: "4755",
  officialIrUrl: OFFICIAL_IR_URL,
  updatedAt: RETRIEVED_AT,
};

export const rakutenPeriod = {
  id: "fy2026-q3",
  fiscalYear: 2026,
  quarter: 3 as const,
  label: "2026年12月期 第3四半期",
  isCumulative: true,
};

export const rakutenKessanSource: SourceRef = source(
  "2026年12月期 第3四半期決算短信",
  `${KESSAN_BASE_URL}26Q3tanshin_J.pdf`,
  "決算短信",
);

export const rakutenPresentationSource: SourceRef = source(
  "2026年12月期 第3四半期決算説明資料",
  `${KESSAN_BASE_URL}26Q3PPT_J.pdf`,
  "決算説明資料",
);

export const rakutenMetrics: FinancialMetric[] = [
  {
    key: "operatingRevenue",
    label: "売上収益",
    value: 2_006_118,
    previousValue: 1_787_635,
    yoyPercent: 12.2,
    unit: "百万円",
    sourceUrl: `${KESSAN_BASE_URL}26Q3tanshin_J.pdf`,
    retrievedAt: RETRIEVED_AT,
  },
  {
    key: "operatingIncome",
    label: "営業利益",
    value: 89_924,
    previousValue: 1_346,
    yoyPercent: null,
    unit: "百万円",
    sourceUrl: `${KESSAN_BASE_URL}26Q3tanshin_J.pdf`,
    retrievedAt: RETRIEVED_AT,
  },
  {
    key: "pretaxIncome",
    label: "税引前四半期利益",
    value: 19_188,
    unit: "百万円",
    sourceUrl: `${KESSAN_BASE_URL}26Q3tanshin_J.pdf`,
    retrievedAt: RETRIEVED_AT,
  },
  {
    key: "netIncomeAttributableToOwners",
    label: "親会社の所有者に帰属する四半期利益",
    value: -73_638,
    previousValue: -151_294,
    yoyPercent: null,
    unit: "百万円",
    sourceUrl: `${KESSAN_BASE_URL}26Q3tanshin_J.pdf`,
    retrievedAt: RETRIEVED_AT,
  },
  {
    key: "basicEarningsPerShare",
    label: "基本的1株当たり四半期純損失",
    value: -33.81,
    unit: "円",
    sourceUrl: `${KESSAN_BASE_URL}26Q3tanshin_J.pdf`,
    retrievedAt: RETRIEVED_AT,
  },
  {
    key: "totalAssets",
    label: "総資産",
    value: 28_953_847,
    unit: "百万円",
    sourceUrl: `${KESSAN_BASE_URL}26Q3tanshin_J.pdf`,
    retrievedAt: RETRIEVED_AT,
  },
  {
    key: "totalEquity",
    label: "資本合計",
    value: 1_177_754,
    unit: "百万円",
    sourceUrl: `${KESSAN_BASE_URL}26Q3tanshin_J.pdf`,
    retrievedAt: RETRIEVED_AT,
  },
  {
    key: "shareholdersEquity",
    label: "親会社所有者に帰属する持分",
    value: 761_393,
    unit: "百万円",
    sourceUrl: `${KESSAN_BASE_URL}26Q3tanshin_J.pdf`,
    retrievedAt: RETRIEVED_AT,
  },
  {
    key: "equityRatio",
    label: "親会社所有者帰属持分比率",
    value: 2.6,
    unit: "%",
    sourceUrl: `${KESSAN_BASE_URL}26Q3tanshin_J.pdf`,
    retrievedAt: RETRIEVED_AT,
  },
];

export const rakutenEarningsSummary: EarningsSummary = {
  period: rakutenPeriod,
  metrics: rakutenMetrics,
  profitBreakdown: {
    unit: "百万円",
    sourceUrl: `${KESSAN_BASE_URL}26Q3tanshin_J.pdf`,
    retrievedAt: RETRIEVED_AT,
    operating: [
      // 商品及び役務提供に係る原価 516,163
      { label: "原価", value: -516_163 },
      // 従業員給付費用 299,602
      { label: "人件費", value: -299_602 },
      // 減価償却費及び償却費 224,778
      { label: "減価償却", value: -224_778 },
      // 広告宣伝費及び販売促進費 273,444
      { label: "広告など販促", value: -273_444 },
      // 営業費用の残り -550,570（通信費及び保守費 47,136 + 委託費及び外注費 119,797 + 貸倒引当金繰入額 38,243 + 金融事業の支払利息 78,823 + 金融事業の支払手数料 25,387 + 保険サービス費用 36,616 + その他 204,568）と、その他の収益・費用の純額 -51,637（その他の収益 6,919 + その他の費用 -58,556）の合算
      { label: "その他", value: -602_207 },
    ],
    attributable: [
      { label: "金融収益・費用", value: -69_099 },
      { label: "法人税等", value: -41_301 },
      // 持分法投資損失 -1,637 と非支配持分帰属利益 -51,525 の合算
      { label: "持分関連", value: -53_162 },
    ],
  },
  sources: [rakutenKessanSource],
};

export const rakutenPresentation: Presentation = {
  id: "rakuten-fy2026-q3-presentation",
  title: "2026年12月期 第3四半期決算説明資料",
  publishedAt: "2026-11-13",
  period: rakutenPeriod,
  documentUrl: `${KESSAN_BASE_URL}26Q3PPT_J.pdf`,
  sources: [rakutenPresentationSource],
  summaryPoints: [
    {
      text: "売上収益は第3四半期として過去最高を更新",
      sourceUrl: `${KESSAN_BASE_URL}26Q3PPT_J.pdf`,
      retrievedAt: RETRIEVED_AT,
    },
    {
      text: "Non-GAAP営業利益はMNOサービス開始後の過去最高",
      sourceUrl: `${KESSAN_BASE_URL}26Q3PPT_J.pdf`,
      retrievedAt: RETRIEVED_AT,
    },
    {
      text: "フィンテックとモバイルが増収を牽引",
      sourceUrl: `${KESSAN_BASE_URL}26Q3PPT_J.pdf`,
      retrievedAt: RETRIEVED_AT,
    },
  ],
};
