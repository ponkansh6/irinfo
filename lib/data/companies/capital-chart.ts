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
  periodSuffix: "年度" | "年12月期";
  rangeLabel: string;
  latestNote: string;
  debtNote: string;
  equityNote: string;
};

const retrievedAt = "2026-12-12";

export function buildCapitalChartSeries(
  records: readonly CapitalRecord[],
  options: CapitalChartOptions,
): {
  series: readonly QuarterlyChartSeries<string>[];
  sources: readonly SourceRef[];
} {
  const sources = [...new Map(records.map((record) => [record.source, {
    label: `${options.company} ${record.period.replace(/^fy(\d+)-q([1-4])$/, `$1${options.periodSuffix}Q$2`)} 決算短信`,
    url: record.source,
    retrievedAt,
    docType: "決算短信" as const,
  }])).values()];
  const years = [...new Set(records.map(({ period }) => Number(period.match(/^fy(\d+)-q[1-4]$/)?.[1])))];
  const yearGroups = years.map((year, groupIndex) => {
    const startIndex = records.findIndex(({ period }) => period.startsWith(`fy${year}-`));
    const nextYearIndex = years[groupIndex + 1];
    const endIndex = nextYearIndex === undefined
      ? records.length
      : records.findIndex(({ period }) => period.startsWith(`fy${nextYearIndex}-`));
    return { label: String(year), suffix: options.periodSuffix, startIndex, endIndex };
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

  return {
    series: ([
      { key: "capital-debt", label: "有利子負債", value: "debt", note: options.debtNote },
      { key: "capital-equity", label: "自己資本（ROIC用）", value: "equity", note: options.equityNote },
    ] as const).map(({ key, label, value, note }) => ({
      key,
      label,
      unit: "百万円" as const,
      points: records.map((record, index) => {
        const { fiscalYear, quarter } = periodParts[index];
        const label = options.periodSuffix === "年度"
          ? `${fiscalYear}年度 Q${quarter}`
          : `${fiscalYear}年12月期 Q${quarter}`;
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
