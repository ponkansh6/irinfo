import type {
  QuarterlyChartPoint,
  QuarterlyChartSeries,
  QuarterlyMovingAveragePoint,
} from "@/lib/data/quarterly";
import type { SourceRef } from "@/lib/data/schema";

type SegmentKey = "internetService" | "fintech" | "mobile";
export type RakutenSegmentPeriodId = `fy${number}-q${1 | 2 | 3 | 4}`;

type SegmentValues = Readonly<Record<SegmentKey, number>>;
type Period = {
  id: RakutenSegmentPeriodId;
  label: string;
  fiscalYear: number;
  quarter: 1 | 2 | 3 | 4;
  values: SegmentValues;
};

const source: SourceRef = {
  label: "2026年12月期 第3四半期決算データシート（四半期Non-GAAP営業利益。FY26Q3ネットは短信と1百万円差）",
  url: "https://corp.rakuten.co.jp/investors/assets/doc/documents/26Q3Datasheet.xlsx",
  retrievedAt: "2026-12-12",
  docType: "その他",
};

function period(
  fiscalYear: number,
  quarter: 1 | 2 | 3 | 4,
  internetService: number,
  fintech: number,
  mobile: number,
): Period {
  return {
    id: `fy${fiscalYear}-q${quarter}`,
    label: `${fiscalYear}年12月期 Q${quarter}`,
    fiscalYear,
    quarter,
    values: { internetService, fintech, mobile },
  };
}

// This official data sheet reports standalone quarterly Non-GAAP values. They are
// used directly; cumulative values are not differenced to derive these points.
const history: readonly Period[] = [
  period(2023, 2, 12_237, 30_097, -77_290),
  period(2023, 3, 13_731, 25_439, -75_169),
  period(2023, 4, 29_381, 31_824, -63_857),
  period(2024, 1, 10_478, 36_053, -65_581),
  period(2024, 2, 15_761, 38_658, -53_924),
  period(2024, 3, 21_169, 39_994, -48_680),
  period(2024, 4, 37_729, 38_672, -40_748),
  period(2025, 1, 12_783, 43_744, -51_345),
  period(2025, 2, 13_676, 43_217, -37_113),
  period(2025, 3, 23_814, 54_999, -38_648),
  period(2025, 4, 36_961, 57_328, -35_049),
  period(2026, 1, 21_170, 58_532, -38_025),
  period(2026, 2, 23_057, 69_176, -33_055),
  period(2026, 3, 16_371, 68_011, -28_658),
];

const segmentLabels: Readonly<Record<SegmentKey, string>> = {
  internetService: "インターネットサービス Non-GAAP営業利益",
  fintech: "フィンテック Non-GAAP営業利益",
  mobile: "モバイル Non-GAAP営業利益",
};

const displayPeriods = history.filter(({ fiscalYear }) => fiscalYear >= 2024);
const chartConfig = {
  yearGroups: [
    { label: "2024", suffix: "年", startIndex: 0, endIndex: 4 },
    { label: "2025", suffix: "年", startIndex: 4, endIndex: 8 },
    { label: "2026", suffix: "年", startIndex: 8, endIndex: 11 },
  ],
  rangeLabel: "2024年12月期Q1〜2026年12月期Q3",
  latestNote: "Q3まで公表・FY25/26組替あり（FY25未遡及）",
} as const;

function movingAveragePoints(
  points: readonly QuarterlyChartPoint[],
  segmentKey: SegmentKey,
): readonly QuarterlyMovingAveragePoint<string>[] {
  return points.map((point) => {
    const index = history.findIndex(({ id }) => id === point.periodId);
    const window = history.slice(index - 3, index + 1);
    const value = window.length === 4
      ? window.reduce((sum, item) => sum + item.values[segmentKey], 0) / 4
      : null;
    return { ...point, value };
  });
}

const segmentKeys = Object.keys(segmentLabels) as SegmentKey[];

export const rakutenSegmentQuarterlySeries: readonly QuarterlyChartSeries[] =
  segmentKeys.map((key) => ({
    key: `rakuten-segment-${key}`,
    label: segmentLabels[key],
    unit: "百万円",
    points: displayPeriods.map((item) => ({
      periodId: item.id,
      label: item.label,
      fiscalYear: item.fiscalYear,
      quarter: item.quarter,
      value: item.values[key],
      unit: "百万円",
    })),
    note: "公式データシートの四半期単独Non-GAAP営業利益（非IFRSのセグメント損益。累計差分ではなく開示単独値）。FY25はAI費用配賦の遡及修正後、FY26はポイント事業の一部移管後の値だがFY25に移管は遡及されておらず、年度をまたぐ比較には注意。FY26Q3のインターネットサービスは丸めにより短信掲載値と1百万円差があり、データシート値を使用。",
    chart: chartConfig,
    latestNote: chartConfig.latestNote,
    sources: [source],
  }));

export const rakutenSegmentQuarterlyMovingAverageSeries =
  rakutenSegmentQuarterlySeries.map((series, index) => ({
    key: series.key,
    label: series.label,
    unit: series.unit,
    points: movingAveragePoints(series.points, segmentKeys[index]),
  }));
