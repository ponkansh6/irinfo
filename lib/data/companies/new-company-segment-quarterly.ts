import {
  fy2024To2026Q2Chart,
  type QuarterlyChartMovingAverageSeries,
  type QuarterlyChartSeries,
} from "@/lib/data/quarterly";
import type { SourceRef } from "@/lib/data/schema";

type CompanySlug = "hitachi" | "nec" | "fujitsu";
type PeriodValues = Readonly<Record<string, number>>;
type Result = {
  series: readonly QuarterlyChartSeries[];
  movingAverageSeries: readonly QuarterlyChartMovingAverageSeries[];
};

const periods = [
  "fy2024-q1", "fy2024-q2", "fy2024-q3", "fy2024-q4",
  "fy2025-q1", "fy2025-q2", "fy2025-q3", "fy2025-q4",
  "fy2026-q1", "fy2026-q2",
].map((periodId, index) => {
  const fiscalYear = 2024 + Math.floor(index / 4);
  const quarter = (index % 4 + 1) as 1 | 2 | 3 | 4;
  return { periodId, fiscalYear, quarter, label: `${fiscalYear}年度 Q${quarter}`, unit: "百万円" as const };
});

function source(label: string, url: string): SourceRef {
  return { label, url, retrievedAt: "2026-12-30", docType: "決算説明資料" };
}

const hitachiSources = [
  source("日立 2025年度決算補足資料（セグメント別2024年度・2025年度実績、P4・P6,7、十億円）", "https://www.hitachi.com/content/dam/hitachi/global/ja_jp/press/files/2026/04/0427/2025_Ansup.xlsx"),
  source("日立 2026年度第2四半期決算補足資料（セグメント別実績、十億円）", "https://www.hitachi.com/content/dam/hitachi/global/ja_jp/press/files/2026/10/1028/2026_2Qsup.xlsx"),
];
const necSources = [
  source("NEC 2025年度第1四半期決算概要（5ページ、億円）", "https://group.nec/assets/global/ja/about/ir/library/pdf/250729/250729-01.pdf#page=5"),
  source("NEC 2025年度第2四半期決算概要（7ページ、億円）", "https://group.nec/assets/global/ja/about/ir/library/pdf/251029/251029-01.pdf#page=7"),
  source("NEC 2025年度第3四半期決算概要（7ページ、億円）", "https://group.nec/assets/global/ja/about/ir/library/pdf/260129/260129-01.pdf#page=7"),
  source("NEC 2025年度通期決算概要（7ページ、億円）", "https://group.nec/assets/global/ja/about/ir/library/pdf/260428/260428-01.pdf#page=7"),
  source("NEC 2026年度第2四半期決算概要（6ページ、十億円）", "https://group.nec/assets/global/ja/about/ir/library/pdf/261028/261028-01.pdf#page=6"),
];
const fujitsuSources = [
  source("富士通 2024年度決算概要（55ページ、事業別セグメント情報・四半期別、億円）", "https://global.fujitsu/-/media/Project/Fujitsu/Fujitsu-HQ/ir/documents/Financial_Results/2024/FY/2024FY-Financial-Summary-ja.pdf#page=55"),
  source("富士通 2026年度第2四半期決算概要（38ページ、事業別セグメント情報・四半期別、億円）", "https://resources.global.fujitsu/prir/2026/10/2026Q2-Financial-Summary-ja.pdf#page=38"),
];

// 日立 FY2024は2025年度補足資料の組替値（新定義Adjusted EBITA）。ただしDSS・CI・全社及び消去は
// 2026年度期首の事業移管前の範囲で、FY2025（移管後範囲へ組替済み）と範囲が一致しない。
const hitachiRows: readonly PeriodValues[] = [
  { digital: 78_700, energy: 63_900, mobility: 16_800, connective: 71_400, other: -400, corporate: -6_200 },
  { digital: 90_400, energy: 44_200, mobility: 18_000, connective: 84_000, other: 5_900, corporate: -4_600 },
  { digital: 95_700, energy: 67_900, mobility: 21_400, connective: 100_000, other: 1_100, corporate: -4_500 },
  { digital: 129_200, energy: 75_900, mobility: 38_500, connective: 89_800, other: 5_100, corporate: 600 },
  { digital: 71_400, energy: 78_400, mobility: 21_700, connective: 63_200, other: 3_800, corporate: -1_200 },
  { digital: 118_100, energy: 94_200, mobility: 19_000, connective: 91_700, other: 8_700, corporate: -7_600 },
  { digital: 113_300, energy: 117_900, mobility: 31_100, connective: 97_200, other: 5_100, corporate: -18_600 },
  { digital: 174_100, energy: 125_300, mobility: 36_100, connective: 88_000, other: 5_100, corporate: -25_500 },
  { digital: 85_500, energy: 129_000, mobility: 30_400, connective: 83_400, other: 4_500, corporate: -9_500 },
  { digital: 125_900, energy: 145_800, mobility: 25_400, connective: 94_900, other: 9_500, corporate: -25_500 },
];
const hitachi = build("hitachi", {
  rows: hitachiRows,
  labels: {
    digital: "デジタルシステム＆サービス Adjusted EBITA",
    energy: "エナジー Adjusted EBITA",
    mobility: "モビリティ Adjusted EBITA",
    connective: "コネクティブインダストリーズ Adjusted EBITA",
    other: "その他 Adjusted EBITA",
    corporate: "全社及び消去 Adjusted EBITA",
  },
  note: "会社公表のAdjusted EBITA。補足資料の十億円単位を百万円へ換算しています。全社及び消去を含みます。デジタルシステム＆サービスとコネクティブインダストリーズは2026年度期首の事業移管で範囲が変わります。単独表示の2025年度は移管後の範囲へ組替済みで、4期MAは2025年度Q3まで移管前の旧区分、Q4からは移管後の範囲で計算します。全社及び消去は境界をまたぐ4期MAを表示しません。",
  sources: hitachiSources,
  // 事業範囲の境界: fy2024-q4とfy2025-q1の間（対象系列のみ）
  boundaryAfter: { digital: "fy2024-q4", connective: "fy2024-q4", corporate: "fy2024-q4" },
  // 2025年度決算補足資料 P4（digital）・P6,7（connective）の移管前FY2025 Q1〜Q3単独値（十億円→百万円）
  legacy: {
    values: {
      "fy2025-q1": { digital: 66_400, connective: 68_300 },
      "fy2025-q2": { digital: 109_900, connective: 99_900 },
      "fy2025-q3": { digital: 108_700, connective: 101_800 },
    },
    beforeLabel: "移管前",
    afterLabel: "移管後",
    note: "2025年度Q3までは移管前、Q4からは移管後の事業範囲で計算しています。2025年度Q1〜Q3は単独表示と集計範囲が異なります。先頭の欠測は、同じ基準の過去4四半期が揃っていないためです。",
  },
});

// NEC FY2024・FY2025は新セグメント組替後の調整後営業利益、FY2026はNon-GAAP営業利益（新範囲）。
// 各資料の単独四半期列をそのまま使う（FY25-Q2 ITサービス78,900を再差分しない）。
const necRows: readonly PeriodValues[] = [
  { itServices: 11_600, socialInfrastructure: 1_500, other: 1_200, adjustments: -1_700 },
  { itServices: 44_600, socialInfrastructure: 10_300, other: -1_100, adjustments: -5_500 },
  { itServices: 62_700, socialInfrastructure: 27_600, other: -200, adjustments: -700 },
  { itServices: 132_900, socialInfrastructure: 21_100, other: -2_900, adjustments: -14_200 },
  { itServices: 36_700, socialInfrastructure: 9_800, other: -500, adjustments: -4_300 },
  { itServices: 78_900, socialInfrastructure: 18_800, other: -2_400, adjustments: -5_500 },
  { itServices: 80_100, socialInfrastructure: -700, other: -1_500, adjustments: -3_500 },
  { itServices: 141_000, socialInfrastructure: 46_500, other: 200, adjustments: -6_800 },
  { itServices: 57_800, socialInfrastructure: 16_100, other: 3_400, adjustments: -2_500 },
  { itServices: 102_600, socialInfrastructure: 20_300, other: 2_000, adjustments: -11_300 },
];
const nec = build("nec", {
  rows: necRows,
  labels: {
    itServices: "ITサービス セグメント利益",
    socialInfrastructure: "社会インフラ セグメント利益",
    other: "その他 セグメント利益",
    adjustments: "調整額",
  },
  note: "FY24・FY25は調整後営業利益、FY26 Q1・Q2はNon-GAAP営業利益です。FY26から会社の利益指標が変わったため、定義変更をまたぐ4期MAは表示しません。表示値は決算資料の億円・十億円を百万円へ換算しています。公表単位の丸めにより区分合計と連結値に差が生じる場合があります。",
  sources: necSources,
  boundaryAfter: { itServices: "fy2025-q4", socialInfrastructure: "fy2025-q4", other: "fy2025-q4", adjustments: "fy2025-q4" },
});

// 富士通 FY2024は2024年度決算概要の億円単独値（現行6期と精度を揃える）。
const fujitsuRows: readonly PeriodValues[] = [
  { services: 34_900, hardware: -3_600, ubiquitous: 4_400, corporate: -19_100 },
  { services: 53_700, hardware: 6_800, ubiquitous: 6_800, corporate: -17_900 },
  { services: 72_800, hardware: 11_000, ubiquitous: 8_900, corporate: -21_800 },
  { services: 128_400, hardware: 47_100, ubiquitous: 11_000, corporate: -16_400 },
  { services: 47_800, hardware: 1_300, ubiquitous: 8_200, corporate: -22_300 },
  { services: 71_700, hardware: 11_100, ubiquitous: 13_500, corporate: -10_200 },
  { services: 96_400, hardware: 24_500, ubiquitous: 9_700, corporate: -22_900 },
  { services: 145_300, hardware: 29_900, ubiquitous: 7_300, corporate: -21_200 },
  { services: 62_800, hardware: -3_700, ubiquitous: 4_400, corporate: -8_600 },
  { services: 70_900, hardware: 8_200, ubiquitous: 8_900, corporate: -29_100 },
];
const fujitsu = build("fujitsu", {
  rows: fujitsuRows,
  labels: {
    services: "サービスソリューション 調整後営業利益",
    hardware: "ハードウェアソリューション 調整後営業利益",
    ubiquitous: "ユビキタスソリューション 調整後営業利益",
    corporate: "消去・全社 調整後営業利益",
  },
  note: "継続事業の調整後営業利益。会社資料の億円単位を百万円へ換算しています。億円単位の丸めにより合計と連結値に差が生じる場合があります。",
  sources: fujitsuSources,
  boundaryAfter: {},
});

export const newCompanySegmentQuarterlySeries: Record<CompanySlug, Result> = { hitachi, nec, fujitsu };

function build(
  company: CompanySlug,
  options: {
    rows: readonly PeriodValues[];
    labels: Readonly<Record<string, string>>;
    note: string;
    sources: readonly SourceRef[];
    /** 系列キーごとに、定義・事業範囲が変わる境界の直前periodId。境界をまたぐ4期MAは欠測。 */
    boundaryAfter: Readonly<Record<string, string>>;
    /** 境界をまたぐ窓だけを旧区分の実績で計算するための代替値（periodId→事業キー→金額）。 */
    legacy?: {
      values: Readonly<Record<string, PeriodValues>>;
      beforeLabel: string;
      afterLabel: string;
      note: string;
    };
  },
): Result {
  const keys = Object.keys(options.labels);
  const series: QuarterlyChartSeries[] = keys.map((key) => ({
    key: `${company}-segment-${key}`,
    label: options.labels[key]!,
    unit: "百万円",
    note: options.note,
    chart: fy2024To2026Q2Chart,
    latestNote: fy2024To2026Q2Chart.latestNote,
    sources: options.sources,
    points: periods.map((period, index) => ({ ...period, value: options.rows[index]![key]! })),
  }));
  const movingAverageSeries: QuarterlyChartMovingAverageSeries[] = keys.map((key) => {
    const boundaryIndex = options.boundaryAfter[key]
      ? periods.findIndex(({ periodId }) => periodId === options.boundaryAfter[key])
      : -1;
    const legacy = options.legacy;
    const hasLegacy = Boolean(legacy && Object.values(legacy.values).some((row) => key in row));
    const lastLegacyIndex = hasLegacy
      ? Math.max(...periods.flatMap((period, index) => (key in (legacy!.values[period.periodId] ?? {}) ? [index] : [])))
      : -1;
    return {
      key: `${company}-segment-${key}`,
      label: options.labels[key]!,
      unit: "百万円",
      ...(hasLegacy ? { scopeNote: legacy!.note } : {}),
      points: periods.map((period, index) => {
        if (index < 3) return { ...period, value: null };
        const crossesBoundary = boundaryIndex >= 0 && index - 3 <= boundaryIndex && index > boundaryIndex;
        let value: number | null = null;
        if (!crossesBoundary) {
          const window = options.rows.slice(index - 3, index + 1).map((row) => row[key]);
          value = window.every((item) => item !== undefined && Number.isFinite(item))
            ? window.reduce((sum, item) => sum + item!, 0) / 4
            : null;
        } else if (hasLegacy) {
          // 境界以前は既存行、以後は旧区分表の全該当期を使う。新旧を期別に混ぜない。
          const window = periods.slice(index - 3, index + 1).map((windowPeriod, offset) => {
            const windowIndex = index - 3 + offset;
            return windowIndex <= boundaryIndex
              ? options.rows[windowIndex]![key]
              : legacy!.values[windowPeriod.periodId]?.[key];
          });
          value = window.every((item) => item !== undefined && Number.isFinite(item))
            ? window.reduce((sum, item) => sum + item!, 0) / 4
            : null;
        }
        return {
          ...period,
          value,
          ...(hasLegacy && value !== null
            ? { scopeLabel: index <= lastLegacyIndex ? legacy!.beforeLabel : legacy!.afterLabel }
            : {}),
        };
      }),
    };
  });
  return { series, movingAverageSeries };
}


export { build as buildNewCompanySegmentQuarterly };
