import type { SourceRef } from "@/lib/data/schema";
import type {
  QuarterlyChartConfig,
  QuarterlyChartMovingAverageSeries,
  QuarterlyChartSeries,
  QuarterlyEarningsAdjustmentRecord,
  QuarterlyMovingAveragePoint,
} from "@/lib/data/quarterly";

type Period<PId extends string> = {
  periodId: PId;
  fiscalYear: number;
  quarter: 1 | 2 | 3 | 4;
  label: string;
};

export type EarningsAdjustmentQuarterlyData<PId extends string = string> = {
  incomeTaxHistory: ReadonlyMap<string, number>;
  quarterlySeries: readonly QuarterlyChartSeries<PId>[];
  movingAverageSeries: readonly QuarterlyChartMovingAverageSeries<PId>[];
  sources: readonly SourceRef[];
};

function parsePeriod<PId extends string>(periodId: PId, label: string): Period<PId> {
  const match = periodId.match(/^fy(\d+)-q([1-4])$/);
  if (!match) throw new Error(`四半期IDが不正です: ${periodId}`);
  return {
    periodId,
    fiscalYear: Number(match[1]),
    quarter: Number(match[2]) as 1 | 2 | 3 | 4,
    label,
  };
}

function previousPeriod(period: Period<string>): string | null {
  return period.quarter === 1
    ? null
    : `fy${period.fiscalYear}-q${period.quarter - 1}`;
}

function buildChartConfig<PId extends string>(
  periods: readonly Period<PId>[],
  latestNote: string,
  yearSuffix: string,
): QuarterlyChartConfig {
  const years = [...new Set(periods.map(({ fiscalYear }) => fiscalYear))];
  return {
    yearGroups: years.map((year) => {
      const startIndex = periods.findIndex(({ fiscalYear }) => fiscalYear === year);
      const endIndex = periods.findIndex(({ fiscalYear }) => fiscalYear > year);
      return {
        label: String(year),
        suffix: yearSuffix,
        startIndex,
        endIndex: endIndex < 0 ? periods.length : endIndex,
      };
    }),
    rangeLabel: `${periods[0]?.label ?? ""}〜${periods.at(-1)?.label ?? ""}`,
    latestNote,
  };
}

/**
 * Builds quarter-only profit bridge items from cumulative official disclosures.
 * Financial income and expense are supplied net as a signed contribution to
 * attributable profit; income tax is supplied with the same contribution sign.
 */
export function buildEarningsAdjustmentQuarterlyData<PId extends string>(input: {
  records: readonly QuarterlyEarningsAdjustmentRecord<PId>[];
  displayPeriodIds: readonly PId[];
  labelFor: (periodId: PId) => string;
  latestNote: string;
  yearSuffix?: string;
  chart?: QuarterlyChartConfig;
}): EarningsAdjustmentQuarterlyData<PId> {
  const recordByPeriod = new Map(input.records.map((record) => [record.periodId, record]));
  const periods = input.displayPeriodIds.map((periodId) =>
    parsePeriod(periodId, input.labelFor(periodId)),
  );
  const chart = input.chart ?? buildChartConfig(periods, input.latestNote, input.yearSuffix ?? "年度");
  const metrics = [
    { key: "finance-net", label: "金融収益・費用", field: "cumulativeFinanceNet" as const },
    { key: "income-tax", label: "法人税等", field: "cumulativeIncomeTax" as const },
  ];

  const quarterlySeries = metrics.map(({ key, label, field }): QuarterlyChartSeries<PId> => {
    const points = periods.map((period) => {
      const current = recordByPeriod.get(period.periodId);
      const previousId = previousPeriod(period);
      const previous = previousId ? recordByPeriod.get(previousId as PId) : undefined;
      const value = current
        ? current[field] - (period.quarter === 1 ? 0 : previous?.[field] ?? Number.NaN)
        : null;
      return {
        ...period,
        value: value !== null && Number.isFinite(value) ? value : null,
        unit: "百万円" as const,
      };
    });
    return {
      key: `earnings-adjustment-${key}`,
      label,
      unit: "百万円",
      points,
      note: "累計値の差し引きで算出。金融収益・費用と法人税等は帰属利益への符号付き寄与額です。",
      chart,
      latestNote: input.latestNote,
      sources: input.records.map(({ source }) => source),
    };
  });

  const history = new Map<string, Map<string, number>>();
  for (const metric of metrics) {
    const byPeriod = new Map<string, number>();
    for (const record of input.records) {
      const period = parsePeriod(record.periodId, input.labelFor(record.periodId));
      const previousId = previousPeriod(period);
      const previous = previousId ? recordByPeriod.get(previousId as PId) : undefined;
      if (period.quarter === 1 || previous) {
        byPeriod.set(
          record.periodId,
          record[metric.field] - (period.quarter === 1 ? 0 : previous![metric.field]),
        );
      }
    }
    history.set(metric.key, byPeriod);
  }

  const movingAverageSeries = quarterlySeries.map((series, index) => {
    const values = history.get(metrics[index].key)!;
    const points: QuarterlyMovingAveragePoint<PId>[] = periods.map((period) => {
      const ord = period.fiscalYear * 4 + period.quarter;
      const window = [ord - 3, ord - 2, ord - 1, ord];
      const quarterValues = window.map((value) => {
        const year = Math.floor((value - 1) / 4);
        const quarter = value - year * 4;
        return values.get(`fy${year}-q${quarter}`);
      });
      const availableQuarterValues = quarterValues.filter(
        (value): value is number => value !== undefined,
      );
      return {
        ...period,
        value: availableQuarterValues.length === 4
          ? availableQuarterValues.reduce((sum, value) => sum + value, 0) / 4
          : null,
        unit: "百万円",
      };
    });
    return { key: series.key, label: series.label, unit: series.unit, points };
  });

  return {
    incomeTaxHistory: history.get("income-tax")!,
    quarterlySeries,
    movingAverageSeries,
    sources: [...new Map(input.records.map(({ source }) => [source.url, source])).values()],
  };
}
