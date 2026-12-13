import type {
  Company,
  EarningsSummary,
  FiscalPeriod,
  FinancialMetric,
  Presentation,
  SourceRef,
} from "@/lib/data/schema";

const RETRIEVED_AT = "2026-12-13";
const KESSAN_URL =
  "https://www.kddi.com/content/dam/kddi-com/extlib/files/corporate/ir/library/presentation/2027/pdf/kddi_2027_2qc_QMvjv1.pdf";
const PRESENTATION_URL =
  "https://www.kddi.com/content/dam/kddi-com/extlib/files/corporate/ir/library/presentation/2027/pdf/kddi_261106_main_X5IBau.pdf";

export const kddiKessanSource: SourceRef = {
  label: "2027年3月期 第2四半期（中間期）決算短信〔IFRS〕（連結）",
  url: KESSAN_URL,
  retrievedAt: RETRIEVED_AT,
  docType: "決算短信",
};

export const kddiPresentationSource: SourceRef = {
  label: "2027年3月期 第2四半期 決算説明資料",
  url: PRESENTATION_URL,
  retrievedAt: RETRIEVED_AT,
  docType: "決算説明資料",
};

export const kddiCompany: Company = {
  slug: "kddi",
  name: "KDDI株式会社",
  ticker: "9433",
  officialIrUrl: "https://www.kddi.com/corporate/ir/",
  updatedAt: RETRIEVED_AT,
};

export const kddiPeriod: FiscalPeriod = {
  id: "fy2026-q2",
  fiscalYear: 2026,
  quarter: 2,
  label: "2027年3月期 第2四半期（中間期）",
  isCumulative: true,
};

export const kddiMetrics: FinancialMetric[] = [
  {
    key: "operatingRevenue",
    label: "売上高",
    value: 3_052_811,
    previousValue: 2_916_005,
    unit: "百万円",
    yoyPercent: 4.7,
    sourceUrl: KESSAN_URL,
    retrievedAt: RETRIEVED_AT,
  },
  {
    key: "operatingIncome",
    label: "営業利益",
    value: 559_291,
    previousValue: 555_004,
    unit: "百万円",
    yoyPercent: 0.8,
    sourceUrl: KESSAN_URL,
    retrievedAt: RETRIEVED_AT,
  },
  {
    key: "adjustedOperatingIncome",
    label: "調整後営業利益",
    value: 633_082,
    previousValue: 555_702,
    unit: "百万円",
    yoyPercent: 13.9,
    sourceUrl: KESSAN_URL,
    retrievedAt: RETRIEVED_AT,
  },
  {
    key: "pretaxIncome",
    label: "税引前中間利益",
    value: 593_307,
    previousValue: 563_397,
    unit: "百万円",
    yoyPercent: 5.3,
    sourceUrl: KESSAN_URL,
    retrievedAt: RETRIEVED_AT,
  },
  {
    key: "netIncomeAttributableToOwners",
    label: "親会社の所有者に帰属する中間利益",
    value: 363_274,
    previousValue: 359_882,
    unit: "百万円",
    yoyPercent: 0.9,
    sourceUrl: KESSAN_URL,
    retrievedAt: RETRIEVED_AT,
  },
  {
    key: "basicEarningsPerShare",
    label: "基本的1株当たり中間利益",
    value: 96.83,
    unit: "円",
    sourceUrl: KESSAN_URL,
    retrievedAt: RETRIEVED_AT,
  },
  {
    key: "totalAssets",
    label: "総資産",
    value: 18_846_331,
    unit: "百万円",
    sourceUrl: KESSAN_URL,
    retrievedAt: RETRIEVED_AT,
  },
  {
    key: "shareholdersEquity",
    label: "親会社の所有者に帰属する持分",
    value: 5_001_786,
    unit: "百万円",
    sourceUrl: KESSAN_URL,
    retrievedAt: RETRIEVED_AT,
  },
  {
    key: "equityRatio",
    label: "親会社所有者帰属持分比率",
    value: 26.5,
    unit: "%",
    sourceUrl: KESSAN_URL,
    retrievedAt: RETRIEVED_AT,
  },
];

export const kddiEarningsSummary: EarningsSummary = {
  period: kddiPeriod,
  metrics: kddiMetrics,
  profitBreakdown: {
    unit: "百万円",
    sourceUrl: KESSAN_URL,
    retrievedAt: RETRIEVED_AT,
    operating: [
      { label: "売上原価", value: -1_720_817 },
      { label: "販売費及び一般管理費", value: -800_074 },
      // その他の収益 11,720 とその他の費用 -7,366 の純額
      { label: "その他の収益・費用純額", value: 4_354 },
      { label: "持分法による投資損益", value: 23_016 },
      // 営業区間の合計は短信の百万円未満四捨五入により差額と1百万円差がある
    ],
    attributable: [
      // 金融収益 9,998 と金融費用 -25,580 の純額
      { label: "金融収益・費用純額", value: -15_582 },
      { label: "その他の営業外損益", value: 49_598 },
      { label: "法人所得税費用", value: -186_371 },
      { label: "非支配持分への利益配分", value: -43_662 },
    ],
  },
  sources: [kddiKessanSource],
};

export const kddiPresentation: Presentation = {
  id: "kddi-fy2026-q2-presentation",
  title: "2027年3月期 第2四半期 決算説明資料",
  publishedAt: "2026-11-06",
  period: kddiPeriod,
  documentUrl: PRESENTATION_URL,
  summaryPoints: [
    {
      text: "売上高・利益ともに期初計画を上回る順調な進捗",
      sourceUrl: PRESENTATION_URL,
      retrievedAt: RETRIEVED_AT,
    },
    {
      text: "各セグメント増収増益。テレコムコアを中心に順調に進展",
      sourceUrl: PRESENTATION_URL,
      retrievedAt: RETRIEVED_AT,
    },
  ],
  sources: [kddiPresentationSource],
};
