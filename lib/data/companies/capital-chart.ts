import type { SourceRef } from "@/lib/data/schema";
import type { QuarterlyChartSeries } from "@/lib/data/quarterly";

export type CapitalRecord = {
  period: string;
  debt: number | null;
  equity: number | null;
  source: string;
};

type CapitalChartOptions = {
  company: string;
  periodSuffix: "年度" | "年12月期" | "年3月期";
  rangeLabel: string;
  latestNote: string;
  debtNote: string;
  equityNote: string;
  additionalSources?: readonly SourceRef[];
  debtLabel?: string;
  retrievedAt?: string;
};

type SharedChartOptions = Pick<CapitalChartOptions,
  "company" | "periodSuffix" | "rangeLabel" | "latestNote" | "additionalSources" | "retrievedAt"
>;

type CashChartOptions = SharedChartOptions & {
  note: string;
  label: string;
};

const retrievedAt = "2026-12-12";

function buildQuarterlyChartContext(
  records: readonly CapitalRecord[],
  options: SharedChartOptions,
) {
  const sourceRetrievedAt = options.retrievedAt ?? retrievedAt;
  const displayYear = (fiscalYear: number) =>
    options.periodSuffix === "年3月期" ? fiscalYear + 1 : fiscalYear;
  const recordSources = records.map((record) => {
    const match = record.period.match(/^fy(\d+)-q([1-4])$/);
    const sourceLabel = match
      ? `${options.company} ${displayYear(Number(match[1]))}${options.periodSuffix}Q${match[2]} 決算短信`
      : `${options.company} ${record.period} 決算短信`;
    return [record.source, {
      label: sourceLabel,
      url: record.source,
      retrievedAt: sourceRetrievedAt,
      docType: "決算短信" as const,
    }] as const;
  });
  const sources = [...new Map([
    ...recordSources,
    ...(options.additionalSources ?? []).map((source) => [source.url, source] as const),
  ]).values()];
  const years = [...new Set(records.map(({ period }) => Number(period.match(/^fy(\d+)-q[1-4]$/)?.[1])))];
  const yearGroups = years.map((year, groupIndex) => {
    const startIndex = records.findIndex(({ period }) => period.startsWith(`fy${year}-`));
    const nextYearIndex = years[groupIndex + 1];
    const endIndex = nextYearIndex === undefined
      ? records.length
      : records.findIndex(({ period }) => period.startsWith(`fy${nextYearIndex}-`));
    return { label: String(displayYear(year)), suffix: options.periodSuffix, startIndex, endIndex };
  });
  const periodParts = records.map(({ period }) => {
    const match = period.match(/^fy(\d+)-q([1-4])$/);
    if (!match) throw new Error(`四半期IDが不正です: ${period}`);
    return { fiscalYear: Number(match[1]), quarter: Number(match[2]) as 1 | 2 | 3 | 4 };
  });
  const chart = {
    yearGroups,
    rangeLabel: options.rangeLabel,
    latestNote: options.latestNote,
  };
  const pointLabels = periodParts.map(({ fiscalYear, quarter }) => ({
    fiscalYear,
    quarter,
    label: options.periodSuffix === "年度"
      ? `${fiscalYear}年度 Q${quarter}`
      : options.periodSuffix === "年3月期"
        ? `${fiscalYear + 1}年3月期 Q${quarter}`
        : `${fiscalYear}年12月期 Q${quarter}`,
  }));

  return { sources, chart, pointLabels };
}

export function buildCapitalChartSeries(
  records: readonly CapitalRecord[],
  options: CapitalChartOptions,
): {
  series: readonly QuarterlyChartSeries<string>[];
  sources: readonly SourceRef[];
} {
  const { sources, chart, pointLabels } = buildQuarterlyChartContext(records, options);

  return {
    series: ([
      { key: "capital-debt", label: options.debtLabel ?? "有利子負債（金融事業を除く）", value: "debt", note: options.debtNote },
      { key: "capital-equity", label: "自己資本", value: "equity", note: options.equityNote },
    ] as const).map(({ key, label, value, note }) => ({
      key,
      label,
      unit: "百万円" as const,
      points: records.map((record, index) => {
        const { fiscalYear, quarter, label } = pointLabels[index];
        return {
          periodId: record.period,
          label,
          fiscalYear,
          quarter,
          value: record[value],
          unit: "百万円" as const,
        };
      }),
      note,
      chart,
      latestNote: options.latestNote,
      sources,
    })),
    sources,
  };
}

export function buildCashChartSeries(
  records: readonly CapitalRecord[],
  values: readonly (number | null)[],
  options: CashChartOptions,
): {
  series: QuarterlyChartSeries<string>;
  sources: readonly SourceRef[];
} {
  if (records.length !== values.length) {
    throw new Error(`現金系列の値の数が期間数と一致しません: ${values.length} !== ${records.length}`);
  }

  const { sources, chart, pointLabels } = buildQuarterlyChartContext(records, options);

  return {
    series: {
      key: "cash-equivalents",
      label: options.label,
      unit: "百万円",
      points: records.map((record, index) => ({
        periodId: record.period,
        label: pointLabels[index].label,
        fiscalYear: pointLabels[index].fiscalYear,
        quarter: pointLabels[index].quarter,
        value: values[index],
        unit: "百万円",
      })),
      note: options.note,
      chart,
      latestNote: options.latestNote,
      sources,
    },
    sources,
  };
}
