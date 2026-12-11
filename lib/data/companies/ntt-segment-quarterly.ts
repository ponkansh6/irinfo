import type {
  QuarterlyChartPoint,
  QuarterlyChartSeries,
  QuarterlyMovingAveragePoint,
} from "@/lib/data/quarterly";
import type { SourceRef } from "@/lib/data/schema";

type SegmentKey = "totalIct" | "globalSolutions" | "regionalCommunications";
export type NttSegmentPeriodId = `fy${number}-q${1 | 2 | 3 | 4}`;

type CumulativeSnapshot = {
  id: NttSegmentPeriodId;
  label: string;
  fiscalYear: number;
  quarter: 1 | 2 | 3 | 4;
  values: Readonly<Record<SegmentKey, number | null>>;
  source?: SourceRef;
};

function source(label: string, url: string): SourceRef {
  return { label, url, retrievedAt: "2026-12-12", docType: "決算短信" };
}

function snapshot(
  fiscalYear: number,
  quarter: 1 | 2 | 3 | 4,
  totalIct: number,
  regionalCommunications: number,
  globalSolutions: number,
  sourceRef: SourceRef,
): CumulativeSnapshot {
  return {
    id: `fy${fiscalYear}-q${quarter}`,
    label: `${fiscalYear}年度 Q${quarter}`,
    fiscalYear,
    quarter,
    values: { totalIct, regionalCommunications, globalSolutions },
    source: sourceRef,
  };
}

const fy2024Sources = {
  q1: source("2024年度 第1四半期決算短信（2023年度比較値含む）", "https://group.ntt/jp/newsrelease/2024/08/07/pdf/240807ab.pdf#page=14"),
  q2: source("2024年度 第2四半期決算短信（2023年度比較値含む）", "https://group.ntt/jp/ir/library/results/2024/pdf/fy2024q2kessan1107.pdf#page=14"),
  q3: source("2024年度 第3四半期決算短信（2023年度比較値含む）", "https://group.ntt/jp/newsrelease/2025/02/07/pdf/250207ab.pdf#page=15"),
  q4: source("2024年度 通期決算短信（2023年度比較値含む）", "https://group.ntt/jp/newsrelease/2025/05/09/pdf/250509ac.pdf#page=23"),
} as const;

const snapshots: readonly CumulativeSnapshot[] = [
  snapshot(2023, 1, 292_699, 111_561, 58_304, fy2024Sources.q1),
  snapshot(2023, 2, 580_775, 216_151, 121_871, fy2024Sources.q2),
  snapshot(2023, 3, 902_223, 339_556, 197_057, fy2024Sources.q3),
  snapshot(2023, 4, 1_144_405, 437_691, 309_550, fy2024Sources.q4),
  snapshot(2024, 1, 275_367, 91_694, 58_624, fy2024Sources.q1),
  snapshot(2024, 2, 553_326, 191_288, 149_011, fy2024Sources.q2),
  snapshot(2024, 3, 833_930, 295_613, 235_983, fy2024Sources.q3),
  snapshot(2024, 4, 1_020_520, 295_460, 323_863, fy2024Sources.q4),
  {
    id: "fy2025-q1", label: "2025年度 Q1", fiscalYear: 2025, quarter: 1,
    values: { totalIct: 239_682, globalSolutions: 57_786, regionalCommunications: 97_909 },
    source: source("2025年度 第1四半期決算短信", "https://group.ntt/jp/ir/library/results/2025/pdf/fy2025q1kessan0806.pdf#page=14"),
  },
  {
    id: "fy2025-q2", label: "2025年度 Q2", fiscalYear: 2025, quarter: 2,
    values: { totalIct: 474_722, globalSolutions: 268_977, regionalCommunications: 187_540 },
    source: source("2025年度 第2四半期決算短信", "https://group.ntt/jp/ir/library/results/2025/pdf/fy2025q2kessan1104.pdf#page=14"),
  },
  {
    id: "fy2025-q3", label: "2025年度 Q3", fiscalYear: 2025, quarter: 3,
    values: { totalIct: 745_387, globalSolutions: 384_204, regionalCommunications: 303_248 },
    source: source("2025年度 第3四半期決算短信", "https://group.ntt/jp/newsrelease/2026/02/05/pdf/260205ab.pdf#page=14"),
  },
  {
    id: "fy2025-q4", label: "2025年度 Q4", fiscalYear: 2025, quarter: 4,
    values: { totalIct: 942_062, globalSolutions: 488_211, regionalCommunications: 307_402 },
    source: source("2025年度 通期決算短信", "https://group.ntt/jp/newsrelease/2026/05/08/pdf/260508ab.pdf#page=20"),
  },
  {
    id: "fy2026-q1", label: "2026年度 Q1", fiscalYear: 2026, quarter: 1,
    values: { totalIct: 246_218, globalSolutions: 63_493, regionalCommunications: 98_522 },
    source: source("2026年度 第1四半期決算短信", "https://group.ntt/jp/newsrelease/2026/08/06/pdf/260806ab.pdf#page=14"),
  },
  {
    id: "fy2026-q2", label: "2026年度 Q2", fiscalYear: 2026, quarter: 2,
    values: { totalIct: 482_052, globalSolutions: 144_167, regionalCommunications: 188_247 },
    source: source("2026年度 第2四半期決算短信", "https://group.ntt/jp/ir/library/timely_disclosure/2026/pdf/017.pdf#page=14"),
  },
];

const segmentLabels: Readonly<Record<SegmentKey, string>> = {
  totalIct: "総合ICTセグメント 営業利益",
  globalSolutions: "グローバル・ソリューションセグメント 営業利益",
  regionalCommunications: "地域通信セグメント 営業利益",
};

const displayPeriods = snapshots.filter(({ fiscalYear }) => fiscalYear >= 2024);
const chartConfig = {
  yearGroups: [
    { label: "2024", suffix: "年度", startIndex: 0, endIndex: 4 },
    { label: "2025", suffix: "年度", startIndex: 4, endIndex: 8 },
    { label: "2026", suffix: "年度", startIndex: 8, endIndex: 10 },
  ],
  rangeLabel: "2024年度Q1〜2026年度Q2",
  latestNote: "2026年度はQ2まで公表済み",
} as const;

function standaloneValues(segmentKey: SegmentKey): Map<NttSegmentPeriodId, number | null> {
  const values = new Map<NttSegmentPeriodId, number | null>();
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

export function buildNttSegmentQuarterlyMovingAveragePoints(
  points: readonly QuarterlyChartPoint[],
  standalone: ReadonlyMap<NttSegmentPeriodId, number | null>,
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
const standaloneByKey = new Map<SegmentKey, Map<NttSegmentPeriodId, number | null>>();

export const nttSegmentQuarterlySeries: readonly QuarterlyChartSeries[] = (Object.keys(segmentLabels) as SegmentKey[]).map((key) => {
  const standalone = standaloneValues(key);
  standaloneByKey.set(key, standalone);
  return {
    key: `ntt-segment-${key}`,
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
    note: "各年度の累計営業利益の差分から算出",
    chart: chartConfig,
    latestNote: chartConfig.latestNote,
    sources: allSources,
  };
});

export const nttSegmentQuarterlyMovingAverageSeries = nttSegmentQuarterlySeries.map((series) => {
  const key = series.key.replace("ntt-segment-", "") as SegmentKey;
  const standaloneByPeriod = standaloneByKey.get(key)!;
  return {
    key: series.key,
    label: series.label,
    unit: series.unit,
    points: buildNttSegmentQuarterlyMovingAveragePoints(series.points, standaloneByPeriod),
  };
});
