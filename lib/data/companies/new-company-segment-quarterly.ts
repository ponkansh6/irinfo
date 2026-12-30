import type {
  QuarterlyChartMovingAverageSeries,
  QuarterlyChartSeries,
  QuarterlyChartConfig,
} from "@/lib/data/quarterly";
import type { SourceRef } from "@/lib/data/schema";
import { buildQuarterlyCompanySeries } from "../build-quarterly-company-series";

type CompanySlug = "hitachi" | "nec" | "fujitsu";
type PeriodValues = Readonly<Record<string, number>>;
type Period = {
  periodId: string;
  fiscalYear: number;
  quarter: 1 | 2 | 3 | 4;
  values: PeriodValues;
};
type Result = {
  series: readonly QuarterlyChartSeries[];
  movingAverageSeries: readonly QuarterlyChartMovingAverageSeries[];
};

const periods: readonly Pick<Period, "periodId" | "fiscalYear" | "quarter">[] = [
  { periodId: "fy2025-q1", fiscalYear: 2025, quarter: 1 },
  { periodId: "fy2025-q2", fiscalYear: 2025, quarter: 2 },
  { periodId: "fy2025-q3", fiscalYear: 2025, quarter: 3 },
  { periodId: "fy2025-q4", fiscalYear: 2025, quarter: 4 },
  { periodId: "fy2026-q1", fiscalYear: 2026, quarter: 1 },
  { periodId: "fy2026-q2", fiscalYear: 2026, quarter: 2 },
];

const chart: QuarterlyChartConfig = {
  yearGroups: [
    { label: "2025", suffix: "年度", startIndex: 0, endIndex: 4 },
    { label: "2026", suffix: "年度", startIndex: 4, endIndex: 6 },
  ],
  rangeLabel: "2025年度Q1〜2026年度Q2",
  latestNote: "2026年度はQ2まで公表済み",
};

function source(label: string, url: string): SourceRef {
  return { label, url, retrievedAt: "2026-12-30", docType: "決算説明資料" };
}

const hitachiSource = source(
  "日立 2026年度第2四半期決算補足資料（セグメント別実績、十億円）",
  "https://www.hitachi.com/content/dam/hitachi/global/ja_jp/press/files/2026/10/1028/2026_2Qsup.xlsx",
);
const necSources = [
  source("NEC 2025年度第1四半期決算概要（6ページ、億円）", "https://group.nec/assets/global/ja/about/ir/library/pdf/250729/250729-01.pdf#page=6"),
  source("NEC 2025年度第2四半期決算概要（7ページ、億円）", "https://group.nec/assets/global/ja/about/ir/library/pdf/251029/251029-01.pdf#page=7"),
  source("NEC 2025年度第3四半期決算概要（7ページ、億円）", "https://group.nec/assets/global/ja/about/ir/library/pdf/260129/260129-01.pdf#page=7"),
  source("NEC 2025年度通期決算概要（7ページ、億円）", "https://group.nec/assets/global/ja/about/ir/library/pdf/260428/260428-01.pdf#page=7"),
  source("NEC 2026年度第2四半期決算概要（6ページ、十億円）", "https://group.nec/assets/global/ja/about/ir/library/pdf/261028/261028-01.pdf#page=6"),
];
const fujitsuSource = source(
  "富士通 2026年度第2四半期決算概要（38ページ、事業別セグメント情報・四半期別、億円）",
  "https://resources.global.fujitsu/prir/2026/10/2026Q2-Financial-Summary-ja.pdf#page=38",
);

const hitachiRows: readonly PeriodValues[] = [
  { digital: 71_400, energy: 78_400, mobility: 21_700, connective: 63_200, other: 3_800, corporate: -1_200 },
  { digital: 118_100, energy: 94_200, mobility: 19_000, connective: 91_700, other: 8_700, corporate: -7_600 },
  { digital: 113_300, energy: 117_900, mobility: 31_100, connective: 97_200, other: 5_100, corporate: -18_600 },
  { digital: 174_100, energy: 125_300, mobility: 36_100, connective: 88_000, other: 5_100, corporate: -25_500 },
  { digital: 85_500, energy: 129_000, mobility: 30_400, connective: 83_400, other: 4_500, corporate: -9_500 },
  { digital: 125_900, energy: 145_800, mobility: 25_400, connective: 94_900, other: 9_500, corporate: -25_500 },
];
const hitachi = build("hitachi", {
  periods: periods.map((period, index) => ({ ...period, values: hitachiRows[index] })),
  labels: {
    digital: "デジタルシステム＆サービス Adjusted EBITA",
    energy: "エナジー Adjusted EBITA",
    mobility: "モビリティ Adjusted EBITA",
    connective: "コネクティブインダストリーズ Adjusted EBITA",
    other: "その他 Adjusted EBITA",
    corporate: "全社及び消去 Adjusted EBITA",
  },
  note: "会社公表のAdjusted EBITA。補足資料の十億円単位を百万円へ換算しています。全社及び消去を含みます。",
  sources: [hitachiSource],
});

// FY25 is the company's adjusted operating income; FY26 changed to Non-GAAP.
// The FY25 reports' 1Q and 2Q columns are standalone quarters; the H1 column is cumulative.
// Values are in millions of yen after converting the report's 100-million/10-billion units.
const necRows: readonly PeriodValues[] = [
  { itServices: 36_700, socialInfrastructure: 9_800, other: -500, adjustments: -4_300 },
  { itServices: 78_900, socialInfrastructure: 18_800, other: -2_400, adjustments: -5_500 },
  { itServices: 80_100, socialInfrastructure: -700, other: -1_500, adjustments: -3_500 },
  { itServices: 141_000, socialInfrastructure: 46_500, other: 200, adjustments: -6_800 },
  { itServices: 57_800, socialInfrastructure: 16_100, other: 3_400, adjustments: -2_500 },
  { itServices: 102_600, socialInfrastructure: 20_300, other: 2_000, adjustments: -11_300 },
];
const necBuilt = build("nec", {
  periods: periods.map((period, index) => ({ ...period, values: necRows[index] })),
  labels: {
    itServices: "ITサービス セグメント利益",
    socialInfrastructure: "社会インフラ セグメント利益",
    other: "その他 セグメント利益",
    adjustments: "調整額",
  },
  note: "FY25 Q1〜Q4は調整後営業利益、FY26 Q1・Q2はNon-GAAP営業利益です。FY26から会社の利益指標が変わったため、4期MAはFY25 Q4までに限り、異なる定義をまたいで計算しません。表示値は決算資料の億円・十億円を百万円へ換算しています。公表単位の丸めにより区分合計と連結値に差が生じる場合があります。",
  sources: necSources,
});
const nec = {
  ...necBuilt,
  movingAverageSeries: necBuilt.movingAverageSeries.map((series) => ({
    ...series,
    points: series.points.map((point, index) => ({ ...point, value: index <= 3 ? point.value : null })),
  })),
};

const fujitsuRows: readonly PeriodValues[] = [
  { services: 47_800, hardware: 1_300, ubiquitous: 8_200, corporate: -22_300 },
  { services: 71_700, hardware: 11_100, ubiquitous: 13_500, corporate: -10_200 },
  { services: 96_400, hardware: 24_500, ubiquitous: 9_700, corporate: -22_900 },
  { services: 145_300, hardware: 29_900, ubiquitous: 7_300, corporate: -21_200 },
  { services: 62_800, hardware: -3_700, ubiquitous: 4_400, corporate: -8_600 },
  { services: 70_900, hardware: 8_200, ubiquitous: 8_900, corporate: -29_100 },
];
const fujitsu = build("fujitsu", {
  periods: periods.map((period, index) => ({ ...period, values: fujitsuRows[index] })),
  labels: {
    services: "サービスソリューション 調整後営業利益",
    hardware: "ハードウェアソリューション 調整後営業利益",
    ubiquitous: "ユビキタスソリューション 調整後営業利益",
    corporate: "消去・全社 調整後営業利益",
  },
  note: "継続事業の調整後営業利益。会社資料の億円単位を百万円へ換算しています。億円単位の丸めにより合計と連結値に差が生じる場合があります。",
  sources: [fujitsuSource],
});

export const newCompanySegmentQuarterlySeries: Record<CompanySlug, Result> = { hitachi, nec, fujitsu };

function build(
  company: CompanySlug,
  options: {
    periods: readonly Period[];
    labels: Readonly<Record<string, string>>;
    note: string;
    sources: readonly SourceRef[];
  },
): Result {
  const result = buildQuarterlyCompanySeries({
    prefix: `${company}-segment-`,
    periods: options.periods,
    displayPeriods: options.periods,
    labels: options.labels,
    chart,
    note: options.note,
    sources: options.sources,
    labelFor: ({ fiscalYear, quarter }) => `${fiscalYear}年度 Q${quarter}`,
  });
  return result;
}
