import type {
  QuarterlyChartPoint,
  QuarterlyChartSeries,
  QuarterlyMovingAveragePoint,
} from "@/lib/data/quarterly";
import type { SourceRef } from "@/lib/data/schema";
import { selectSegmentKeysAtLeastTenPercent } from "@/lib/data/segment-quarterly-selection";
import { softbankSegmentComposition } from "./softbank-segments";

type SegmentKey = "consumer" | "enterprise" | "distribution" | "mediaEc";
export type SoftbankSegmentPeriodId = `fy${number}-q${1 | 2 | 3 | 4}`;

type CumulativeSnapshot = {
  id: SoftbankSegmentPeriodId;
  label: string;
  fiscalYear: number;
  quarter: 1 | 2 | 3 | 4;
  values: Readonly<Record<SegmentKey, number | null>>;
  source?: SourceRef;
};

const latestSegmentPeriod =
  softbankSegmentComposition.periods[softbankSegmentComposition.periods.length - 1]!;

export const softbankSegmentQuarterlyTargetKeys: readonly SegmentKey[] =
  selectSegmentKeysAtLeastTenPercent(
    latestSegmentPeriod.segments,
    latestSegmentPeriod.totals.revenue,
  ) as SegmentKey[];

function source(label: string, fiscalYear: number, date: string): SourceRef {
  return {
    label,
    url: `https://www.softbank.jp/corp/set/data/ir/documents/financial_reports/fy${fiscalYear}/pdf/sbkk_financial_report_${date}.pdf`,
    retrievedAt: "2026-12-15",
    docType: "決算短信",
  };
}

function snapshot(
  fiscalYear: number,
  quarter: 1 | 2 | 3 | 4,
  consumer: number,
  enterprise: number,
  distribution: number,
  mediaEc: number,
  sourceRef: SourceRef,
): CumulativeSnapshot {
  return {
    id: `fy${fiscalYear}-q${quarter}`,
    label: `${fiscalYear + 1}年3月期 Q${quarter}`,
    fiscalYear,
    quarter,
    values: { consumer, enterprise, distribution, mediaEc },
    source: sourceRef,
  };
}

const snapshots: readonly CumulativeSnapshot[] = [
  snapshot(2023, 1, 148_014, 40_145, 7_247, 56_211, source("2025年3月期 第1四半期決算短信（前年同期比較値）", 2024, "20240806")),
  snapshot(2023, 2, 309_495, 84_001, 13_529, 109_019, source("2025年3月期 第2四半期決算短信（前年同期比較値）", 2024, "20241108")),
  snapshot(2023, 3, 422_884, 128_286, 20_288, 163_535, source("2025年3月期 第3四半期決算短信（前年同期比較値）", 2024, "20250210")),
  snapshot(2023, 4, 495_193, 166_822, 26_245, 197_950, source("2025年3月期 第4四半期決算短信（前年同期比較値）", 2024, "20250508")),
  snapshot(2024, 1, 156_365, 41_465, 7_686, 96_123, source("2026年3月期 第1四半期決算短信（前年同期比較値）", 2025, "20250805")),
  snapshot(2024, 2, 321_998, 94_446, 16_223, 148_284, source("2026年3月期 第2四半期決算短信（前年同期比較値）", 2025, "20251105")),
  snapshot(2024, 3, 440_539, 140_438, 23_848, 211_487, source("2026年3月期 第3四半期決算短信（前年同期比較値）", 2025, "20260209")),
  snapshot(2024, 4, 530_437, 170_267, 30_434, 258_838, source("2026年3月期 第4四半期決算短信（前年同期比較値）", 2025, "20260511")),
  snapshot(2025, 1, 153_814, 48_795, 11_944, 70_700, source("2027年3月期 第1四半期決算短信（前年同期比較値）", 2026, "20260804")),
  snapshot(2025, 2, 330_851, 104_070, 21_988, 167_529, source("2027年3月期 第2四半期決算短信（前年同期比較値）", 2026, "20261109")),
  snapshot(2025, 3, 468_333, 158_088, 30_804, 206_279, source("2026年3月期 第3四半期決算短信", 2025, "20260209")),
  snapshot(2025, 4, 550_807, 192_390, 35_259, 240_418, source("2026年3月期 第4四半期決算短信", 2025, "20260511")),
  snapshot(2026, 1, 152_919, 62_229, 12_919, 66_699, source("2027年3月期 第1四半期決算短信", 2026, "20260804")),
  snapshot(2026, 2, 322_927, 124_785, 25_440, 126_479, source("2027年3月期 第2四半期決算短信", 2026, "20261109")),
];

const segmentLabels: Readonly<Record<SegmentKey, string>> = {
  consumer: "コンシューマ 営業利益",
  enterprise: "エンタープライズ 営業利益",
  distribution: "ディストリビューション 営業利益",
  mediaEc: "メディア・EC 営業利益",
};

const displayPeriods = snapshots.filter(({ fiscalYear }) => fiscalYear >= 2024);
const chartConfig = {
  yearGroups: [
    { label: "2025", suffix: "年3月期", startIndex: 0, endIndex: 4 },
    { label: "2026", suffix: "年3月期", startIndex: 4, endIndex: 8 },
    { label: "2027", suffix: "年3月期", startIndex: 8, endIndex: 10 },
  ],
  rangeLabel: "2025年3月期Q1〜2027年3月期Q2",
  latestNote: "2027年3月期はQ2まで公表済み",
} as const;

function standaloneValues(segmentKey: SegmentKey): Map<SoftbankSegmentPeriodId, number | null> {
  const values = new Map<SoftbankSegmentPeriodId, number | null>();
  let previousPeriod: CumulativeSnapshot | undefined;
  for (const period of snapshots) {
    const cumulative = period.values[segmentKey];
    const previousCumulative = previousPeriod?.values[segmentKey];
    const standalone = period.quarter === 1
      ? cumulative
      : cumulative !== null && previousCumulative !== null && previousCumulative !== undefined
        ? cumulative - previousCumulative
        : null;
    values.set(period.id, standalone);
    previousPeriod = period.quarter === 4 ? undefined : period;
  }
  return values;
}

export function buildSoftbankSegmentQuarterlyMovingAveragePoints(
  points: readonly QuarterlyChartPoint[],
  standalone: ReadonlyMap<SoftbankSegmentPeriodId, number | null>,
): readonly QuarterlyMovingAveragePoint<string>[] {
  return points.map((point) => {
    const displayIndex = snapshots.findIndex(({ id }) => id === point.periodId);
    const window = snapshots.slice(displayIndex - 3, displayIndex + 1);
    const values = window.map(({ id }) => standalone.get(id) ?? null);
    const value = values.length === 4 && values.every((item) => item !== null)
      ? values.reduce<number>((sum, item) => sum + (item ?? 0), 0) / 4
      : null;
    return { ...point, value };
  });
}

const allSources = snapshots.flatMap(({ source: ref }) => ref ? [ref] : []);
const standaloneByKey = new Map<SegmentKey, Map<SoftbankSegmentPeriodId, number | null>>();

export const softbankSegmentQuarterlySeries: readonly QuarterlyChartSeries[] =
  softbankSegmentQuarterlyTargetKeys.map((key) => {
    const standalone = standaloneValues(key);
    standaloneByKey.set(key, standalone);
    return {
      key: `softbank-segment-${key}`,
      label: segmentLabels[key],
      unit: "百万円",
      points: displayPeriods.map((period) => ({
        periodId: period.id,
        label: period.label,
        fiscalYear: period.fiscalYear,
        quarter: period.quarter,
        value: standalone.get(period.id) ?? null,
        unit: "百万円",
      })),
      note: "最新構成期（2027年3月期第2四半期累計）で連結売上高の10%以上を占めるセグメントのみ表示。各年度の累計セグメント利益（営業利益）の差分から単独四半期値を算出。過去期は翌年同期短信の前年同期比較値（遡及修正後）を採用。",
      chart: chartConfig,
      latestNote: chartConfig.latestNote,
      sources: allSources,
    };
  });

export const softbankSegmentQuarterlyMovingAverageSeries =
  softbankSegmentQuarterlySeries.map((series) => {
    const key = series.key.replace("softbank-segment-", "") as SegmentKey;
    const standaloneByPeriod = standaloneByKey.get(key)!;
    return {
      key: series.key,
      label: series.label,
      unit: series.unit,
      points: buildSoftbankSegmentQuarterlyMovingAveragePoints(series.points, standaloneByPeriod),
    };
  });
