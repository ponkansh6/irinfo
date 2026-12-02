import type {
  Company,
  EarningsSummary,
  FiscalPeriod,
  FinancialMetric,
  Presentation,
  SourceRef,
} from "@/lib/data/schema";

const RETRIEVED_AT = "2026-11-26";
const KESSAN_URL =
  "https://group.ntt/jp/ir/library/results/2026/pdf/fy2026q2kessan1104.pdf";
const PRESENTATION_URL =
  "https://group.ntt/jp/ir/library/presentation/2026/261104.pdf";

const FY2024_INTERIM_SOURCE_URL =
  "https://group.ntt/jp/ir/library/results/2025/pdf/fy2025q2kessan1104.pdf";

export const nttFy2024InterimData = {
  values: {
    operatingRevenue: 6_590_625,
    operatingIncome: 920_255,
    netIncomeAttributableToOwners: 554_792,
  },
  source: {
    label: "2025年度 第2四半期（中間期）決算短信〔IFRS〕（連結）",
    url: FY2024_INTERIM_SOURCE_URL,
    retrievedAt: RETRIEVED_AT,
    docType: "決算短信",
  } satisfies SourceRef,
  note: "前年同期欄から転記",
} as const;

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
    previousValue: 6_772_713,
    unit: "百万円",
    yoyPercent: 8.7,
    sourceUrl: KESSAN_URL,
    retrievedAt: RETRIEVED_AT,
  },
  {
    key: "operatingIncome",
    label: "営業利益",
    value: 830_073,
    previousValue: 945_029,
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
    previousValue: 595_651,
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

export const nttEarningsSummary: EarningsSummary = {
  period: nttPeriod,
  metrics: nttMetrics,
  profitBreakdown: {
    unit: "百万円",
    sourceUrl: KESSAN_URL,
    retrievedAt: RETRIEVED_AT,
    operating: [
      { label: "人件費", value: -1_720_337 },
      // 減価償却費 -910,187 と固定資産除却費 -49,415 の合算
      { label: "減価償却費・除却費", value: -959_602 },
      { label: "経費", value: -3_762_494 },
      // 減損損失 -3,740 と租税公課 -85,908 の合算
      { label: "その他", value: -89_648 },
    ],
    attributable: [
      { label: "金融収益・費用", value: -98_377 },
      { label: "法人税等", value: -251_907 },
      // 持分法損益 34,685 から非支配持分帰属利益 14,281 を控除
      { label: "持分関連", value: 20_404 },
    ],
  },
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
