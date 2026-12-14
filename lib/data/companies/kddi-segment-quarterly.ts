import type {
  QuarterlyChartPoint,
  QuarterlyChartSeries,
  QuarterlyMovingAveragePoint,
} from "@/lib/data/quarterly";
import type { SourceRef } from "@/lib/data/schema";
import { selectSegmentKeysAtLeastTenPercent } from "@/lib/data/segment-quarterly-selection";
import { kddiSegmentComposition } from "./kddi-segments";

type SegmentKey = "telecomCore" | "personalGrowth";
export type KddiSegmentPeriodId = `fy${number}-q${1 | 2 | 3 | 4}`;

type SegmentValues = Readonly<Record<SegmentKey, number>>;
type Period = {
  id: KddiSegmentPeriodId;
  label: string;
  fiscalYear: number;
  quarter: 1 | 2 | 3 | 4;
  values: SegmentValues;
};

const latestSegmentPeriod =
  kddiSegmentComposition.periods[kddiSegmentComposition.periods.length - 1]!;

export const kddiSegmentQuarterlyTargetKeys: readonly SegmentKey[] =
  selectSegmentKeysAtLeastTenPercent(
    latestSegmentPeriod.segments,
    latestSegmentPeriod.totals.revenue,
  ) as SegmentKey[];

const source: SourceRef = {
  label: "2027年3月期 第2四半期決算詳細資料（セグメント別調整後営業利益）",
  url: "https://www.kddi.com/content/dam/kddi-com/extlib/files/corporate/ir/library/presentation/2027/pdf/kddi_261106_data_sN7ynb.pdf",
  retrievedAt: "2026-12-15",
  docType: "その他",
};

function period(
  fiscalYear: number,
  quarter: 1 | 2 | 3 | 4,
  telecomCore: number,
  personalGrowth: number,
): Period {
  return {
    id: `fy${fiscalYear}-q${quarter}`,
    label: `${fiscalYear + 1}年3月期 Q${quarter}`,
    fiscalYear,
    quarter,
    values: { telecomCore, personalGrowth },
  };
}

// This official presentation material reports standalone quarterly
// adjusted operating income values. They are used directly; cumulative
// values are not differenced to derive these points.
const history: readonly Period[] = [
  period(2025, 1, 176_317, 50_773),
  period(2025, 2, 196_982, 60_067),
  period(2025, 3, 204_141, 58_033),
  period(2025, 4, 198_952, 51_500),
  period(2026, 1, 210_706, 55_491),
  period(2026, 2, 224_967, 59_444),
];

const segmentLabels: Readonly<Record<SegmentKey, string>> = {
  telecomCore: "テレコムコア 調整後営業利益",
  personalGrowth: "パーソナルグロース 調整後営業利益",
};

const displayPeriods = history;
const chartConfig = {
  yearGroups: [
    { label: "2026", suffix: "年3月期", startIndex: 0, endIndex: 4 },
    { label: "2027", suffix: "年3月期", startIndex: 4, endIndex: 6 },
  ],
  rangeLabel: "2026年3月期Q1〜2027年3月期Q2",
  latestNote: "2027年3月期はQ2まで公表済み・新区分は2026年3月期から組替",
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

export const kddiSegmentQuarterlySeries: readonly QuarterlyChartSeries[] =
  kddiSegmentQuarterlyTargetKeys.map((key) => ({
    key: `kddi-segment-${key}`,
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
    note: "最新構成期（2027年3月期第2四半期累計）で連結売上高の10%以上を占めるセグメントのみ表示。セグメント利益は営業利益そのものではなく、非経常的な損益等を除外した調整後営業利益ベース。2027年3月期から報告セグメントが再編され、2026年3月期は組替後の値（第3・第4四半期は監査前の参考値）。それ以前は旧区分のため表示しない。値は決算詳細資料の四半期単独値。",
    chart: chartConfig,
    latestNote: chartConfig.latestNote,
    sources: [source],
  }));

export const kddiSegmentQuarterlyMovingAverageSeries =
  kddiSegmentQuarterlySeries.map((series) => {
    const key = series.key.replace("kddi-segment-", "") as SegmentKey;
    return {
      key: series.key,
      label: series.label,
      unit: series.unit,
      points: movingAveragePoints(series.points, key),
    };
  });
