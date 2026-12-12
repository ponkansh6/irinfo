import type {
  QuarterlyChartSeries,
  QuarterlyChartMovingAverageSeries,
  QuarterlyMovingAveragePoint,
} from "@/lib/data/quarterly";
import type { SourceRef } from "@/lib/data/schema";

type CostKey = "personnel" | "depreciation" | "expenses";
type CostPeriodId = `fy${number}-q${1 | 2 | 3 | 4}`;

type CostQuarter = {
  periodId: CostPeriodId;
  fiscalYear: number;
  quarter: 1 | 2 | 3 | 4;
  values: Readonly<Record<CostKey, number>>;
  source: SourceRef;
};

const RETRIEVED_AT = "2026-12-12";
function source(fiscalYear: number, quarter: 1 | 2 | 3 | 4): SourceRef {
  const periodId = `fy${fiscalYear}-q${quarter}` as CostPeriodId;
  const urls: Record<CostPeriodId, string> = {
    "fy2025-q1": "https://group.ntt/jp/ir/library/results/2025/pdf/fy2025q1kessan0806.pdf",
    "fy2025-q2": "https://group.ntt/jp/ir/library/results/2025/pdf/fy2025q2kessan1104.pdf",
    "fy2025-q3": "https://group.ntt/jp/ir/library/results/2025/pdf/fy2025q3kessan0205.pdf",
    "fy2025-q4": "https://group.ntt/jp/ir/library/results/2025/pdf/fy2025q4kessan0508.pdf",
    "fy2026-q1": "https://group.ntt/jp/ir/library/results/2026/pdf/fy2026q1kessan0806.pdf",
    "fy2026-q2": "https://group.ntt/jp/ir/library/results/2026/pdf/fy2026q2kessan1104.pdf",
  };
  return {
    label: quarter === 4
      ? `${fiscalYear}年度 通期決算短信`
      : `${fiscalYear}年度 第${quarter}四半期決算短信`,
    url: urls[periodId],
    retrievedAt: RETRIEVED_AT,
    docType: "決算短信",
  };
}

function period(
  fiscalYear: number,
  quarter: 1 | 2 | 3 | 4,
  personnel: number,
  depreciation: number,
  disposal: number,
  expenses: number,
): CostQuarter {
  return {
    periodId: `fy${fiscalYear}-q${quarter}`,
    fiscalYear,
    quarter,
    // Official releases report costs as positive amounts; use negative values to
    // align these expense graphs with the waterfall's operating-profit bridge.
    values: {
      personnel: -personnel,
      depreciation: -(depreciation + disposal),
      expenses: -expenses,
    },
    source: source(fiscalYear, quarter),
  };
}

const periods: readonly CostQuarter[] = [
  period(2025, 1, 785_500, 438_778, 19_298, 1_571_049),
  period(2025, 2, 741_468, 440_759, 22_491, 1_726_292),
  period(2025, 3, 848_640, 448_764, 23_020, 1_773_947),
  period(2025, 4, 839_279, 462_682, 54_973, 2_136_630),
  period(2026, 1, 857_687, 452_493, 21_822, 1_812_537),
  period(2026, 2, 862_650, 457_694, 27_593, 1_949_957),
];

const labels: Readonly<Record<CostKey, string>> = {
  personnel: "人件費",
  depreciation: "減価償却費・除却費",
  expenses: "経費",
};

const chart = {
  yearGroups: [
    { label: "2025", suffix: "年度", startIndex: 0, endIndex: 4 },
    { label: "2026", suffix: "年度", startIndex: 4, endIndex: 6 },
  ],
  rangeLabel: "2025年度Q1〜2026年度Q2",
  latestNote: "2026年度はQ2まで公表済み",
} as const;

export const nttCostQuarterlySeries: readonly QuarterlyChartSeries[] = (
  Object.keys(labels) as CostKey[]
).map((key) => ({
  key: `ntt-cost-${key}`,
  label: labels[key],
  unit: "百万円",
  points: periods.map((item) => ({
    periodId: item.periodId,
    label: `${item.fiscalYear}年度 Q${item.quarter}`,
    fiscalYear: item.fiscalYear,
    quarter: item.quarter,
    value: item.values[key],
    unit: "百万円",
  })),
  note: "Q1は累計値、Q2以降は当該累計値から直前四半期の累計値を差し引いて算出。減価償却費・除却費は両科目の合計",
  chart,
  latestNote: chart.latestNote,
  sources: periods.map(({ source: ref }) => ref),
}));

export const nttCostQuarterlyMovingAverageSeries: readonly QuarterlyChartMovingAverageSeries[] =
  nttCostQuarterlySeries.map((series) => {
    const points: readonly QuarterlyMovingAveragePoint<string>[] = series.points.map(
      (point, index) => {
        const window = series.points.slice(index - 3, index + 1);
        const completeWindow = window.length === 4 && window.every(({ value }) => value !== null);
        return {
          ...point,
          value: completeWindow
            ? window.reduce((sum, item) => sum + (item.value ?? 0), 0) / 4
            : null,
        };
      },
    );
    return { key: series.key, label: series.label, unit: series.unit, points };
  });
