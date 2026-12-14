import type {
  Company,
  EarningsSummary,
  FiscalPeriod,
  FinancialMetric,
  Presentation,
  SourceRef,
} from "@/lib/data/schema";

const RETRIEVED_AT = "2026-12-14";
const BASE_URL = "https://www.softbank.jp/corp/set/data/ir/documents/financial_reports/";
const KESSAN_URL = `${BASE_URL}fy2026/pdf/sbkk_financial_report_20261109.pdf`;
const PRESENTATION_URL =
  "https://www.softbank.jp/corp/set/data/ir/documents/presentations/fy2026/results/pdf/sbkk_earnings_presentation_20261109.pdf";

export const softbankKessanSource: SourceRef = {
  label: "2027年3月期 第2四半期（中間期）決算短信〔IFRS〕（連結）",
  url: KESSAN_URL,
  retrievedAt: RETRIEVED_AT,
  docType: "決算短信",
};

export const softbankPresentationSource: SourceRef = {
  label: "2027年3月期 第2四半期 決算説明資料",
  url: PRESENTATION_URL,
  retrievedAt: RETRIEVED_AT,
  docType: "決算説明資料",
};

export const softbankCompany: Company = {
  slug: "softbank",
  name: "ソフトバンク株式会社",
  ticker: "9434",
  officialIrUrl: "https://www.softbank.jp/corp/ir/",
  updatedAt: RETRIEVED_AT,
};

export const softbankPeriod: FiscalPeriod = {
  id: "fy2026-q2",
  fiscalYear: 2026,
  quarter: 2,
  label: "2027年3月期 第2四半期（中間期）",
  isCumulative: true,
};

export const softbankMetrics: FinancialMetric[] = [
  {
    key: "operatingRevenue",
    label: "売上高",
    value: 3_798_747,
    previousValue: 3_400_835,
    unit: "百万円",
    yoyPercent: 11.7,
    sourceUrl: KESSAN_URL,
    retrievedAt: RETRIEVED_AT,
  },
  {
    key: "operatingIncome",
    label: "営業利益",
    value: 642_134,
    previousValue: 628_894,
    unit: "百万円",
    yoyPercent: 2.1,
    sourceUrl: KESSAN_URL,
    retrievedAt: RETRIEVED_AT,
  },
  {
    key: "pretaxIncome",
    label: "税引前利益",
    value: 650_654,
    previousValue: 573_961,
    unit: "百万円",
    yoyPercent: 13.4,
    sourceUrl: KESSAN_URL,
    retrievedAt: RETRIEVED_AT,
  },
  {
    key: "netIncomeAttributableToOwners",
    label: "親会社の所有者に帰属する中間利益",
    value: 364_547,
    previousValue: 348_755,
    unit: "百万円",
    yoyPercent: 4.5,
    sourceUrl: KESSAN_URL,
    retrievedAt: RETRIEVED_AT,
  },
  {
    key: "basicEarningsPerShare",
    label: "基本的1株当たり中間利益",
    value: 7.52,
    unit: "円",
    sourceUrl: KESSAN_URL,
    retrievedAt: RETRIEVED_AT,
  },
  {
    key: "totalAssets",
    label: "総資産",
    value: 20_047_515,
    unit: "百万円",
    sourceUrl: KESSAN_URL,
    retrievedAt: RETRIEVED_AT,
  },
  {
    key: "shareholdersEquity",
    label: "親会社の所有者に帰属する持分",
    value: 3_118_049,
    unit: "百万円",
    sourceUrl: KESSAN_URL,
    retrievedAt: RETRIEVED_AT,
  },
  {
    key: "equityRatio",
    label: "親会社所有者帰属持分比率",
    value: 15.6,
    unit: "%",
    sourceUrl: KESSAN_URL,
    retrievedAt: RETRIEVED_AT,
  },
];

export const softbankEarningsSummary: EarningsSummary = {
  period: softbankPeriod,
  metrics: softbankMetrics,
  profitBreakdown: {
    unit: "百万円",
    sourceUrl: KESSAN_URL,
    retrievedAt: RETRIEVED_AT,
    operating: [
      { label: "売上原価", value: -1_959_316 },
      { label: "販売費及び一般管理費", value: -1_201_134 },
      { label: "その他の営業収益", value: 3_837 },
    ],
    attributable: [
      // 持分法損益 -6,810 と減損損失 -4,949 の合計
      { label: "持分法による投資損益等", value: -11_759 },
      // 金融収益 92,598 と金融費用 -72,319 の純額
      { label: "金融収益・費用純額", value: 20_279 },
      { label: "法人所得税", value: -201_296 },
      { label: "非支配持分への利益配分", value: -84_811 },
    ],
  },
  sources: [softbankKessanSource],
};

export const softbankPresentation: Presentation = {
  id: "softbank-fy2026-q2-presentation",
  title: "2027年3月期 第2四半期 決算説明資料",
  publishedAt: "2026-11-09",
  period: softbankPeriod,
  documentUrl: PRESENTATION_URL,
  summaryPoints: [
    {
      text: "売上高・営業利益・親会社帰属利益はいずれも中間期として過去最高",
      sourceUrl: PRESENTATION_URL,
      retrievedAt: RETRIEVED_AT,
    },
    {
      text: "好調な業績を背景に2027年3月期の連結業績予想を上方修正",
      sourceUrl: PRESENTATION_URL,
      retrievedAt: RETRIEVED_AT,
    },
  ],
  sources: [softbankPresentationSource],
};
