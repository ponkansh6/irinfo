import type {
  QuarterlyChartPoint,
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
};

const RETRIEVED_AT = "2026-12-12";
function source(label: string, url: string): SourceRef {
  return { label, url, retrievedAt: RETRIEVED_AT, docType: "決算短信" };
}

const sourceRefs: readonly SourceRef[] = [
  source("2023年度 第1四半期決算短信", "https://group.ntt/jp/ir/library/timely_disclosure/2023/pdf/010.pdf"),
  source("2023年度 第2四半期決算短信", "https://group.ntt/jp/ir/library/timely_disclosure/2023/pdf/019.pdf"),
  source("2023年度 第3四半期決算短信", "https://group.ntt/jp/ir/library/timely_disclosure/2023/pdf/027.pdf"),
  source("2023年度 通期決算短信", "https://group.ntt/jp/ir/library/timely_disclosure/2024/pdf/009.pdf"),
  source("2024年度 第1四半期決算短信", "https://group.ntt/jp/ir/library/timely_disclosure/2024/pdf/013.pdf"),
  source("2024年度 第2四半期決算短信", "https://group.ntt/jp/ir/library/timely_disclosure/2024/pdf/019.pdf"),
  source("2024年度 第3四半期決算短信", "https://group.ntt/jp/ir/library/timely_disclosure/2024/pdf/026.pdf"),
  source("2024年度 通期決算短信", "https://group.ntt/jp/ir/library/timely_disclosure/2025/pdf/009.pdf"),
  source("2025年度 第1四半期決算短信", "https://group.ntt/jp/ir/library/results/2025/pdf/fy2025q1kessan0806.pdf"),
  source("2025年度 第2四半期決算短信", "https://group.ntt/jp/ir/library/results/2025/pdf/fy2025q2kessan1104.pdf"),
  source("2025年度 第3四半期決算短信", "https://group.ntt/jp/ir/library/results/2025/pdf/fy2025q3kessan0205.pdf"),
  source("2025年度 通期決算短信", "https://group.ntt/jp/ir/library/results/2025/pdf/fy2025q4kessan0508.pdf"),
  source("2026年度 第1四半期決算短信", "https://group.ntt/jp/ir/library/results/2026/pdf/fy2026q1kessan0806.pdf"),
  source("2026年度 第2四半期決算短信", "https://group.ntt/jp/ir/library/results/2026/pdf/fy2026q2kessan1104.pdf"),
];

function period(
  fiscalYear: number,
  quarter: 1 | 2 | 3 | 4,
  personnel: number,
  depreciationAndDisposal: number,
  expenses: number,
): CostQuarter {
  return {
    periodId: `fy${fiscalYear}-q${quarter}`,
    fiscalYear,
    quarter,
    // Official releases report costs as positive amounts; expense charts use
    // negative values to align with the operating-profit bridge.
    values: {
      personnel: -personnel,
      depreciation: -depreciationAndDisposal,
      expenses: -expenses,
    },
  };
}

// FY23 Q2–Q4 are retained as history for the first displayed four-quarter MA.
const periods: readonly CostQuarter[] = [
  period(2023, 2, 727_175, 407_135, 1_590_116),
  period(2023, 3, 742_219, 425_777, 1_613_882),
  period(2023, 4, 760_957, 474_621, 1_811_816),
  period(2024, 1, 779_863, 442_442, 1_543_070),
  period(2024, 2, 758_890, 451_535, 1_618_914),
  period(2024, 3, 773_619, 449_938, 1_719_647),
  period(2024, 4, 786_231, 499_800, 1_936_082),
  period(2025, 1, 785_500, 458_076, 1_571_049),
  period(2025, 2, 741_468, 463_250, 1_726_292),
  period(2025, 3, 848_640, 471_784, 1_773_947),
  period(2025, 4, 839_279, 517_655, 2_136_630),
  period(2026, 1, 857_687, 474_315, 1_812_537),
  period(2026, 2, 862_650, 485_287, 1_949_957),
];
const displayPeriods = periods.filter(({ fiscalYear }) => fiscalYear >= 2024);

const labels: Readonly<Record<CostKey, string>> = {
  personnel: "人件費",
  depreciation: "減価償却費・除却費",
  expenses: "経費",
};

const chart = {
  yearGroups: [
    { label: "2024", suffix: "年度", startIndex: 0, endIndex: 4 },
    { label: "2025", suffix: "年度", startIndex: 4, endIndex: 8 },
    { label: "2026", suffix: "年度", startIndex: 8, endIndex: 10 },
  ],
  rangeLabel: "2024年度Q1〜2026年度Q2",
  latestNote: "2026年度はQ2まで公表済み",
} as const;

function buildMovingAveragePoints(
  points: readonly QuarterlyChartPoint[],
  key: CostKey,
): readonly QuarterlyMovingAveragePoint<string>[] {
  return points.map((point) => {
    const index = periods.findIndex(({ periodId }) => periodId === point.periodId);
    const window = periods.slice(index - 3, index + 1);
    const value = window.length === 4
      ? window.reduce((sum, item) => sum + item.values[key], 0) / 4
      : null;
    return { ...point, value };
  });
}

export const nttCostQuarterlySeries: readonly QuarterlyChartSeries[] = (
  Object.keys(labels) as CostKey[]
).map((key) => ({
  key: `ntt-cost-${key}`,
  label: labels[key],
  unit: "百万円",
  points: displayPeriods.map((item) => ({
    periodId: item.periodId,
    label: `${item.fiscalYear}年度 Q${item.quarter}`,
    fiscalYear: item.fiscalYear,
    quarter: item.quarter,
    value: item.values[key],
    unit: "百万円",
  })),
  note: "Q1は累計値、Q2以降は当該累計値から直前四半期までの累計値を差し引いて算出。減価償却費・除却費は両科目の合計",
  chart,
  latestNote: chart.latestNote,
  sources: sourceRefs,
}));

export const nttCostQuarterlyMovingAverageSeries: readonly QuarterlyChartMovingAverageSeries[] =
  nttCostQuarterlySeries.map((series) => {
    const key = series.key.replace("ntt-cost-", "") as CostKey;
    return {
      key: series.key,
      label: series.label,
      unit: series.unit,
      points: buildMovingAveragePoints(series.points, key),
    };
  });
