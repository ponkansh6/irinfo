import type {
  QuarterlyChartMovingAverageSeries,
  QuarterlyChartSeries,
  QuarterlyChartConfig,
  QuarterlyChartPoint,
  QuarterlyMovingAveragePoint,
} from "@/lib/data/quarterly";
import type { SourceRef } from "@/lib/data/schema";

type QuarterlyPeriod<K extends string> = {
  periodId: string;
  fiscalYear: number;
  quarter: 1 | 2 | 3 | 4;
  values: Readonly<Record<K, number>>;
};

type QuarterlyCompanySeriesOptions<K extends string> = {
  prefix: string;
  periods: readonly QuarterlyPeriod<K>[];
  displayPeriods: readonly QuarterlyPeriod<K>[];
  labels: Readonly<Record<K, string>>;
  chart: QuarterlyChartConfig;
  note: string;
  sources: readonly SourceRef[];
  labelFor: (period: QuarterlyPeriod<K>) => string;
};

export function buildQuarterlyCompanySeries<K extends string>(
  options: QuarterlyCompanySeriesOptions<K>,
): {
  series: readonly QuarterlyChartSeries[];
  movingAverageSeries: readonly QuarterlyChartMovingAverageSeries[];
} {
  const periodIndexById = new Map(
    options.periods.map((period, index) => [period.periodId, index]),
  );
  const pairs = (Object.keys(options.labels) as K[]).map((key) => {
    const seriesKey = `${options.prefix}${key}`;
    const points: readonly QuarterlyChartPoint[] = options.displayPeriods.map((period) => ({
      periodId: period.periodId,
      label: options.labelFor(period),
      fiscalYear: period.fiscalYear,
      quarter: period.quarter,
      value: period.values[key],
      unit: "百万円",
    }));
    const movingAveragePoints: readonly QuarterlyMovingAveragePoint<string>[] = points.map((point) => {
      const index = periodIndexById.get(point.periodId) ?? -1;
      const window = options.periods.slice(index - 3, index + 1);
      const value = window.length === 4
        ? window.reduce((sum, period) => sum + period.values[key], 0) / 4
        : null;
      return { ...point, value };
    });
    return {
      series: {
        key: seriesKey,
        label: options.labels[key],
        unit: "百万円" as const,
        points,
        note: options.note,
        chart: options.chart,
        latestNote: options.chart.latestNote,
        sources: options.sources,
      },
      movingAverageSeries: {
        key: seriesKey,
        label: options.labels[key],
        unit: "百万円" as const,
        points: movingAveragePoints,
      },
    };
  });
  return {
    series: pairs.map(({ series }) => series),
    movingAverageSeries: pairs.map(({ movingAverageSeries }) => movingAverageSeries),
  };
}
