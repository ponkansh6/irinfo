import { companyPageEntries, type CompanyPageEntry } from "./companies/company-registry";

export type AnnualPoint = { year: number; label: string | null; value: number | null; index: number | null };
export type AnnualRow = {
  id: string;
  slug: string;
  name: string;
  note: string;
  reports: [string, string][];
  points: AnnualPoint[];
};
export type AnnualComparison = { baseYear: number | null; years: number[]; rows: AnnualRow[] };

type AnnualSource = {
  entry: CompanyPageEntry;
  annual: NonNullable<NonNullable<CompanyPageEntry["earnings"]["expenseQuarterlySeries"]>[number]["annual"]>;
  byYear: Map<number, { label: string; value: number | null }>;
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

export function annualPersonnelComparison(entries = companyPageEntries): AnnualComparison {
  const sources: AnnualSource[] = [];
  for (const entry of entries) {
    const annual = findPersonnelAnnual(entry);
    if (!annual) continue;
    const byYear = new Map<number, { label: string; value: number | null }>();
    for (const point of annual.points) {
      const year = fiscalStartYear(point.periodId, entry.fiscalStart);
      byYear.set(year, { label: point.label, value: point.value });
    }
    sources.push({ entry, annual, byYear });
  }

  const allYears = sources.flatMap((s) => [...s.byYear.keys()]);
  if (allYears.length === 0) return { baseYear: null, years: [], rows: [] };
  const minYear = Math.min(...allYears);
  const maxYear = Math.max(...allYears);
  const years: number[] = [];
  for (let y = minYear; y <= maxYear; y++) years.push(y);

  let baseYear: number | null = null;
  for (const year of years) {
    const ok = sources.every((s) => {
      const p = s.byYear.get(year);
      return p?.value != null && p.value !== 0;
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
    const points: AnnualPoint[] = years.map((year) => {
      const p = source.byYear.get(year);
      const value = p ? p.value : null;
      const label = p ? p.label : null;
      let index: number | null = null;
      if (baseYear != null && baseValue != null && baseValue !== 0 && value != null) {
        index = (Math.abs(value) / Math.abs(baseValue)) * 100;
      }
      return { year, label, value, index };
    });
    rows.push({
      id: `${source.entry.slug}:personnel:annual`,
      slug: source.entry.slug,
      name: source.entry.company.name,
      note: source.annual.note,
      reports: source.annual.reports,
      points,
    });
  }

  return { baseYear, years, rows };
}
