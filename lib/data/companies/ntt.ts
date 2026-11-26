import type {
  Company,
  EarningsSummary,
  FiscalPeriod,
  FinancialMetric,
  Guidance,
  Presentation,
  SourceRef,
} from "@/lib/data/schema";

const RETRIEVED_AT = "2026-11-26";
const KESSAN_URL =
  "https://group.ntt/jp/ir/library/results/2026/pdf/fy2026q2kessan1104.pdf";
const PRESENTATION_URL =
  "https://group.ntt/jp/ir/library/presentation/2026/261104.pdf";

export const nttKessanSource: SourceRef = {
  label: "2026年度 第2四半期 決算短信",
  url: KESSAN_URL,
  retrievedAt: RETRIEVED_AT,
  docType: "決算短信",
};

export const nttPresentationSource: SourceRef = {
  label: "2026年度 第2四半期 決算説明資料",
  url: PRESENTATION_URL,
  retrievedAt: RETRIEVED_AT,
  docType: "決算説明資料",
};

export const nttCompany: Company = {
  slug: "ntt",
  name: "NTT株式会社",
  ticker: "9432",
  officialIrUrl: "https://group.ntt/jp/ir/",
  updatedAt: RETRIEVED_AT,
};

export const nttPeriod: FiscalPeriod = {
  id: "fy2026-q2",
  fiscalYear: 2026,
  quarter: 2,
  label: "2026年度 第2四半期（中間期）",
  isCumulative: true,
};

export const nttMetrics: FinancialMetric[] = [
  {
    key: "operatingRevenue",
    label: "営業収益",
    value: 7_362_154,
    unit: "百万円",
    yoyPercent: 8.7,
    sourceUrl: KESSAN_URL,
    retrievedAt: RETRIEVED_AT,
  },
  {
    key: "operatingIncome",
    label: "営業利益",
    value: 830_073,
    unit: "百万円",
    yoyPercent: -12.2,
    sourceUrl: KESSAN_URL,
    retrievedAt: RETRIEVED_AT,
  },
  {
    key: "pretaxIncome",
    label: "税引前中間利益",
    value: 766_381,
    unit: "百万円",
    yoyPercent: -13.8,
    sourceUrl: KESSAN_URL,
    retrievedAt: RETRIEVED_AT,
  },
  {
    key: "netIncomeAttributableToOwners",
    label: "当社に帰属する中間利益",
    value: 500_193,
    unit: "百万円",
    yoyPercent: -16.0,
    sourceUrl: KESSAN_URL,
    retrievedAt: RETRIEVED_AT,
  },
  {
    key: "basicEarningsPerShare",
    label: "基本的1株当たり中間利益",
    value: 6.15,
    unit: "円",
    sourceUrl: KESSAN_URL,
    retrievedAt: RETRIEVED_AT,
  },
  {
    key: "totalAssets",
    label: "総資産",
    value: 48_733_315,
    unit: "百万円",
    sourceUrl: KESSAN_URL,
    retrievedAt: RETRIEVED_AT,
  },
  {
    key: "shareholdersEquity",
    label: "株主資本",
    value: 9_905_911,
    unit: "百万円",
    sourceUrl: KESSAN_URL,
    retrievedAt: RETRIEVED_AT,
  },
  {
    key: "equityRatio",
    label: "株主資本比率",
    value: 20.3,
    unit: "%",
    sourceUrl: KESSAN_URL,
    retrievedAt: RETRIEVED_AT,
  },
];

export const nttForecastGuidance: Guidance[] = [
  {
    label: "通期営業収益予想",
    value: 15_080_000,
    unit: "百万円",
    sourceUrl: KESSAN_URL,
    retrievedAt: RETRIEVED_AT,
  },
  {
    label: "通期営業利益予想",
    value: 1_730_000,
    unit: "百万円",
    sourceUrl: KESSAN_URL,
    retrievedAt: RETRIEVED_AT,
  },
  {
    label: "通期税引前当期利益予想",
    value: 1_520_000,
    unit: "百万円",
    sourceUrl: KESSAN_URL,
    retrievedAt: RETRIEVED_AT,
  },
  {
    label: "通期当社帰属当期利益予想",
    value: 994_000,
    unit: "百万円",
    sourceUrl: KESSAN_URL,
    retrievedAt: RETRIEVED_AT,
  },
  {
    label: "通期基本的1株当たり当期利益予想",
    value: 12.20,
    unit: "円",
    sourceUrl: KESSAN_URL,
    retrievedAt: RETRIEVED_AT,
  },
];

export const nttDividendGuidance: Guidance[] = [
  {
    label: "年間配当予想",
    value: 5.40,
    unit: "円",
    sourceUrl: KESSAN_URL,
    retrievedAt: RETRIEVED_AT,
  },
  {
    label: "中間配当",
    value: 2.70,
    unit: "円",
    sourceUrl: KESSAN_URL,
    retrievedAt: RETRIEVED_AT,
  },
];

export const nttGuidance: Guidance[] = [
  ...nttForecastGuidance,
  ...nttDividendGuidance,
];

export const nttEarningsSummary: EarningsSummary = {
  period: nttPeriod,
  metrics: nttMetrics,
  sources: [nttKessanSource],
};

export const nttPresentation: Presentation = {
  id: "ntt-fy2026-q2-presentation",
  title: "2026年度 第2四半期 決算説明資料",
  publishedAt: "2026-11-04",
  period: nttPeriod,
  documentUrl: PRESENTATION_URL,
  summaryPoints: [
    {
      text: "対前年増収・減益",
      sourceUrl: PRESENTATION_URL,
      retrievedAt: RETRIEVED_AT,
    },
    {
      text: "営業収益は過去最高を更新",
      sourceUrl: PRESENTATION_URL,
      retrievedAt: RETRIEVED_AT,
    },
  ],
  sources: [nttPresentationSource],
};
