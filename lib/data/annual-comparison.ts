import { companyPageEntries, type CompanyPageEntry } from "./companies/company-registry";
import type { AnnualReportDetail, AnnualSeries } from "./quarterly";
import {
  annualMetricLabels,
  type AnnualMetricKey,
} from "./annual-metrics";

export { annualMetricKeys, annualMetricLabels } from "./annual-metrics";
export type { AnnualMetricKey } from "./annual-metrics";

export type AnnualPoint = { year: number; label: string | null; value: number | null; index: number | null };
export type AnnualRow = {
  id: string;
  slug: string;
  name: string;
  ticker?: string;
  note: string;
  reports: [string, string][];
  reportDetails?: readonly AnnualReportDetail[];
  reason?: string;
  points: AnnualPoint[];
};
export type AnnualComparison = { baseYear: number | null; years: number[]; rows: AnnualRow[] };
export type AnnualComparisonDetail = AnnualComparison & {
  metric: AnnualMetricKey;
  label: string;
  note: string;
};

type AnnualSource = {
  entry: CompanyPageEntry;
  annual: AnnualSeries;
  byYear: Map<number, { label: string | null; value: number | null }>;
};

function fiscalStartYear(periodId: string, fiscalStart: number) {
  const year = Number(periodId);
  if (!Number.isFinite(year)) throw new Error(`Invalid annual periodId: ${periodId}`);
  return fiscalStart === 1 ? year : year - 1;
}

function findPersonnelAnnual(entry: CompanyPageEntry) {
  const series = entry.earnings.expenseQuarterlySeries ?? [];
  return series.find((s) => s.key.endsWith("-personnel"))?.annual;
}

function findAnnual(metric: AnnualMetricKey, entry: CompanyPageEntry): AnnualSeries | undefined {
  if (metric === "personnel") return findPersonnelAnnual(entry);
  return entry.earnings.annualFinancials[metric];
}

const profitMetricLabels: Partial<Record<AnnualMetricKey, string>> = {
  operatingIncome: "営業利益",
  netIncomeAttributableToOwners: "親会社帰属利益",
};

function amountFor(metric: AnnualMetricKey, value: number): number {
  return metric === "personnel" ? Math.abs(value) : value;
}

export function annualComparison(
  metric: AnnualMetricKey,
  entries = companyPageEntries,
): AnnualComparisonDetail {
  const sources: AnnualSource[] = [];
  for (const entry of entries) {
    const annual = findAnnual(metric, entry);
    if (!annual) continue;
    const byYear = new Map<number, { label: string | null; value: number | null }>();
    for (const point of annual.points) {
      const year = fiscalStartYear(point.periodId, entry.fiscalStart);
      byYear.set(year, { label: point.label, value: point.value });
    }
    sources.push({ entry, annual, byYear });
  }

  const allYears = sources.flatMap((s) => [...s.byYear.keys()]);
  if (allYears.length === 0) {
    return { metric, label: annualMetricLabels[metric], note: "", baseYear: null, years: [], rows: [] };
  }
  const minYear = Math.min(...allYears);
  const maxYear = Math.max(...allYears);
  const years: number[] = [];
  for (let y = minYear; y <= maxYear; y++) years.push(y);

  let baseYear: number | null = null;
  for (const year of years) {
    const ok = sources.every((s) => {
      const p = s.byYear.get(year);
      if (p?.value == null) return false;
      const a = amountFor(metric, p.value);
      return profitMetricLabels[metric] ? true : a > 0;
    });
    if (ok) {
      baseYear = year;
      break;
    }
  }

  const rows: AnnualRow[] = [];
  for (const source of sources) {
    const hasAny = source.annual.points.some((p) => p.value != null);
    if (!hasAny) continue;
    const baseValue = baseYear == null ? null : source.byYear.get(baseYear)?.value ?? null;
    const profitLabel = profitMetricLabels[metric];
    const hasNegative = profitLabel != null && years.some((y) => {
      const v = source.byYear.get(y)?.value;
      return v != null && v < 0;
    });
    let reason: string | undefined;
    if (profitLabel) {
      if (baseValue == null) reason = `基準年度の${profitLabel}が未開示のため増減率を算出できません`;
      else if (baseValue <= 0) reason = `基準年度の${profitLabel}が0以下のため増減率を算出できません`;
      else if (hasNegative) reason = metric === "operatingIncome"
        ? "比較期間中に営業赤字があるため増減率の対象外です"
        : "比較期間中に親会社帰属損失があるため増減率の対象外です";
    }

    const points: AnnualPoint[] = years.map((year) => {
      const p = source.byYear.get(year);
      const value = p ? p.value : null;
      const label = p ? p.label : null;
      let index: number | null = null;
      if (
        baseYear != null &&
        baseValue != null &&
        value != null &&
        !reason
      ) {
        const baseAmount = amountFor(metric, baseValue);
        if (baseAmount > 0) {
          index = (amountFor(metric, value) / Math.abs(baseAmount)) * 100;
        }
      }
      return { year, label, value, index };
    });
    rows.push({
      id: `${source.entry.slug}:${metric}:annual`,
      slug: source.entry.slug,
      name: source.entry.company.name,
      ticker: source.entry.company.ticker,
      note: source.annual.note,
      reports: source.annual.reports,
      reportDetails: source.annual.reportDetails,
      ...(reason ? { reason } : {}),
      points,
    });
  }

  return {
    metric,
    label: annualMetricLabels[metric],
    note: "",
    baseYear,
    years,
    rows,
  };
}

export function annualPersonnelComparison(entries = companyPageEntries): AnnualComparison {
  const { baseYear, years, rows } = annualComparison("personnel", entries);
  return { baseYear, years, rows };
}
