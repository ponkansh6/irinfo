import { buildQuarterlyCompanySeries } from "@/lib/data/build-quarterly-company-series";
import type { QuarterlyChartMovingAverageSeries, QuarterlyChartSeries, QuarterlyMovingAveragePoint } from "@/lib/data/quarterly";
import type { SourceRef } from "@/lib/data/schema";
import { KESSAN_BASE_URL, RETRIEVED_AT } from "./rakuten";

type ExpenseKey = "advertising" | "personnel" | "depreciation" | "costOfSales";
type PeriodId = `fy${number}-q${1 | 2 | 3 | 4}`;

type ExpenseQuarter = {
  periodId: PeriodId;
  fiscalYear: number;
  quarter: 1 | 2 | 3 | 4;
  values: Readonly<Record<ExpenseKey, number>>;
};

function source(periodId: PeriodId, label: string): SourceRef {
  const year = Number(periodId.match(/^fy(\d+)-/)?.[1]);
  const quarter = Number(periodId.match(/-q(\d)$/)?.[1]);
  const code = `${String(year).slice(-2)}Q${quarter}`;
  const url = periodId === "fy2023-q2"
    ? "https://www2.jpx.co.jp/disc/47550/140120230809538645.pdf"
    : `${KESSAN_BASE_URL}${code}tanshin_J.pdf`;
  return {
    label,
    url,
    retrievedAt: year === 2023 ? "2026-12-08" : RETRIEVED_AT,
    docType: "決算短信",
  };
}

function period(
  fiscalYear: number,
  quarter: 1 | 2 | 3 | 4,
  advertising: number,
  personnel: number,
  depreciation: number,
  costOfSales: number,
): ExpenseQuarter {
  return {
    periodId: `fy${fiscalYear}-q${quarter}`,
    fiscalYear,
    quarter,
    // Chart expenses use negative values to align with the operating-profit bridge.
    values: {
      advertising: -advertising,
      personnel: -personnel,
      depreciation: -depreciation,
      costOfSales: -costOfSales,
    },
  };
}

// FY23 Q2–Q4 are retained to calculate the first displayed four-quarter average.
const periods: readonly ExpenseQuarter[] = [
  period(2023, 2, 92_278, 89_454, 78_301, 160_458),
  period(2023, 3, 93_597, 91_150, 80_507, 158_994),
  period(2023, 4, 91_454, 87_783, 79_631, 184_934),
  period(2024, 1, 77_844, 89_283, 81_673, 160_685),
  period(2024, 2, 82_406, 92_280, 82_408, 159_595),
  period(2024, 3, 83_202, 90_342, 83_332, 163_896),
  period(2024, 4, 97_411, 93_213, 83_845, 217_897),
  period(2025, 1, 77_635, 93_728, 82_906, 159_766),
  period(2025, 2, 81_052, 93_848, 83_372, 164_683),
  period(2025, 3, 90_477, 96_842, 82_973, 163_027),
  period(2025, 4, 95_263, 96_455, 86_010, 211_378),
  period(2026, 1, 84_401, 100_341, 74_256, 171_042),
  period(2026, 2, 99_706, 96_359, 74_682, 160_167),
  period(2026, 3, 89_337, 102_902, 75_840, 184_954),
];

const displayPeriods = periods.filter(({ fiscalYear }) => fiscalYear >= 2024);
const labels: Readonly<Record<ExpenseKey, string>> = {
  costOfSales: "原価",
  personnel: "人件費",
  depreciation: "減価償却費",
  advertising: "広告など販促",
};
const chart = {
  yearGroups: [
    { label: "2024", suffix: "年", startIndex: 0, endIndex: 4 },
    { label: "2025", suffix: "年", startIndex: 4, endIndex: 8 },
    { label: "2026", suffix: "年", startIndex: 8, endIndex: 11 },
  ],
  rangeLabel: "2024年Q1〜2026年Q3",
  latestNote: "2026年12月期はQ3まで公表済み",
} as const;

const sourceRefs = periods.map(({ fiscalYear, quarter, periodId }) => {
  const label = quarter === 4
    ? `${fiscalYear}年12月期 通期決算短信`
    : `${fiscalYear}年12月期 第${quarter}四半期決算短信`;
  return source(periodId, label);
});

const rakutenExpenseSeries = buildQuarterlyCompanySeries({
  prefix: "rakuten-expense-",
  periods,
  displayPeriods,
  labels,
  chart,
  note: "Q1は累計値、Q2以降は当該累計値から直前四半期までの累計値を差し引いて算出",
  sources: sourceRefs,
  labelFor: ({ fiscalYear, quarter }) => `${fiscalYear}年 Q${quarter}`,
});

export const rakutenExpenseQuarterlySeries = rakutenExpenseSeries.series;
export const rakutenExpenseQuarterlyMovingAverageSeries = rakutenExpenseSeries.movingAverageSeries;

const interestCumulative: Readonly<Record<string, number>> = {
  "fy2023-q1": 4_503,
  "fy2023-q2": 9_482,
  "fy2023-q3": 14_707,
  "fy2023-q4": 20_317,
  "fy2024-q1": 6_171,
  "fy2024-q2": 13_688,
  "fy2024-q3": 22_954,
  "fy2024-q4": 27_619,
  "fy2025-q1": 11_408,
  "fy2025-q2": 24_968,
  "fy2025-q3": 40_365,
  "fy2025-q4": 56_844,
  "fy2026-q1": 23_226,
  "fy2026-q2": 48_816,
  "fy2026-q3": 78_823,
};

const interestHistoryPeriods = periods;
const interestHistoryPoints = interestHistoryPeriods.map((period) => {
  const cumulative = interestCumulative[period.periodId];
  const previous = period.quarter === 1
    ? 0
    : interestCumulative[`fy${period.fiscalYear}-q${period.quarter - 1}`];
  const value = cumulative === undefined || previous === undefined
    ? null
    : -(cumulative - previous);
  return {
    periodId: period.periodId,
    label: `${period.fiscalYear}年 Q${period.quarter}`,
    fiscalYear: period.fiscalYear,
    quarter: period.quarter,
    value,
    unit: "百万円" as const,
  };
});
const interestHistoryMovingAveragePoints: readonly QuarterlyMovingAveragePoint<string>[] = interestHistoryPoints.map((point, index) => {
  const window = interestHistoryPoints.slice(index - 3, index + 1);
  const value = window.length === 4 && window.every(({ value }) => value !== null)
    ? window.reduce((sum, item) => sum + (item.value ?? 0), 0) / 4
    : null;
  return { ...point, value };
});
const interestPoints = interestHistoryPoints.filter(({ fiscalYear }) => fiscalYear >= 2024);
const interestMovingAveragePoints = interestHistoryMovingAveragePoints.filter(({ fiscalYear }) => fiscalYear >= 2024);
const interestPeriods = interestHistoryPeriods.filter(({ fiscalYear }) => fiscalYear >= 2023);
const interestSources = [source("fy2023-q1", "2023年12月期 第1四半期決算短信"), ...interestPeriods.map(({ fiscalYear, quarter, periodId }) => {
  const label = quarter === 4
    ? `${fiscalYear}年12月期 通期決算短信`
    : `${fiscalYear}年12月期 第${quarter}四半期決算短信`;
  return source(periodId, label);
})];
const interestChart = {
  yearGroups: [
    { label: "2024", suffix: "年", startIndex: 0, endIndex: 4 },
    { label: "2025", suffix: "年", startIndex: 4, endIndex: 8 },
    { label: "2026", suffix: "年", startIndex: 8, endIndex: 11 },
  ],
  rangeLabel: "2024年Q1〜2026年Q3",
  latestNote: "2026年12月期はQ3まで公表済み",
} as const;

export const rakutenInterestQuarterlySeries: readonly QuarterlyChartSeries<string>[] = [{
  key: "rakuten-expense-interest",
  label: "金融事業の支払利息",
  unit: "百万円",
  points: interestPoints,
  note: "Q1は累計値を単独値として使用し、Q2以降は当該累計値から直前四半期までの累計値を差し引いて算出。累計値が不足する期の単独値は欠損として表示。費用は正の値で表示します。",
  chart: interestChart,
  latestNote: interestChart.latestNote,
  sources: interestSources,
}];

export const rakutenInterestQuarterlyMovingAverageSeries: readonly QuarterlyChartMovingAverageSeries<string>[] = [{
  key: "rakuten-expense-interest",
  label: "金融事業の支払利息",
  unit: "百万円",
  points: interestMovingAveragePoints,
}];
