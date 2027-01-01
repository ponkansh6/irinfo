import { fiscalStartYear, personnelAnnual } from "./annual-selector";
import { companyPageEntries, type CompanyPageEntry } from "./companies/company-registry";
import type { AnnualReportDetail, AnnualSeries } from "./quarterly";
import type { AnnualMetricKey } from "./annual-metrics";
import {
  adjustedRoicBasis,
  annualComparisonLabels,
  isRatioKey,
  type AnnualComparisonKey,
  type RatioKey,
} from "./comparison-metric-definitions";
import { netDebtToEbitda, netProfitMargin, roic } from "./comparison-ratios";
import {
  annualRatioInputs,
  ratioDefinitionNotes,
} from "./companies/comparison-ratio-inputs";

export { annualMetricKeys, annualMetricLabels } from "./annual-metrics";
export type { AnnualMetricKey } from "./annual-metrics";

export type AnnualPoint = { year: number; label: string | null; value: number | null; index: number | null };
export type AnnualRow = {
  id: string;
  slug: string;
  name: string;
  metricLabel?: string;
  ticker?: string;
  note: string;
  reports: [string, string][];
  reportDetails?: readonly AnnualReportDetail[];
  reason?: string;
  points: AnnualPoint[];
};
export type AnnualComparison = { baseYear: number | null; years: number[]; rows: AnnualRow[] };
export type AnnualComparisonDetail = AnnualComparison & {
  metric: AnnualComparisonKey;
  label: string;
  note: string;
};

type AnnualSource = {
  entry: CompanyPageEntry;
  metricLabel?: string;
  note: string;
  reports: [string, string][];
  reportDetails?: AnnualSeries["reportDetails"];
  byYear: Map<number, { label: string | null; value: number | null }>;
};

function findAnnual(metric: AnnualMetricKey, entry: CompanyPageEntry): AnnualSeries | undefined {
  if (metric === "personnel") return personnelAnnual(entry.earnings.expenseQuarterlySeries);
  // 日立の営業利益比較だけ会社公表の調整後営業利益の専用系列を使う（共通指標は欠測のまま）。
  if (metric === "operatingIncome" && entry.earnings.adjustedOperatingAnnual) {
    return entry.earnings.adjustedOperatingAnnual;
  }
  return entry.earnings.annualFinancials[metric];
}

const profitMetricLabels: Partial<Record<AnnualComparisonKey, string>> = {
  operatingIncome: "営業利益",
  netIncomeAttributableToOwners: "親会社帰属利益",
};

function amountFor(metric: AnnualComparisonKey, value: number): number {
  return metric === "personnel" ? Math.abs(value) : value;
}

const ratioNotes: Record<RatioKey, string> = {
  roic: "ROIC（概算）＝営業利益×（1−仮定税率30%）÷期首・期末の投下資本（有利子負債＋自己資本）平均×100。当サイトの算出値で、会社公表値ではありません。仮定税率は各社の実効税率ではありません。",
  netProfitMargin: "純利益率＝親会社帰属利益÷売上高・営業収益×100。当サイトの算出値です。",
  netDebtToEbitda: "ネットデット/EBITDA＝（有利子負債−現金及び現金同等物）÷EBITDA。当サイトの算出値で、EBITDAの定義は各社で異なります。",
};

function ratioSource(metric: RatioKey, entry: CompanyPageEntry): AnnualSource | undefined {
  const inputs = annualRatioInputs[entry.slug];
  if (!inputs) return undefined;
  const financials = entry.earnings.annualFinancials;
  const flowByEndingYear = (series: AnnualSeries) =>
    new Map(series.points.map((point) => [Number(point.periodId), point.value]));
  const adjusted = metric === "roic" && entry.slug === "hitachi" ? entry.earnings.adjustedOperatingAnnual : undefined;
  const roicIncome = flowByEndingYear(adjusted ?? financials.operatingIncome);
  const attributable = flowByEndingYear(financials.netIncomeAttributableToOwners);
  const investedCapital = (input: (typeof inputs)[number] | undefined) =>
    input && input.debt !== null && input.equity !== null ? input.debt + input.equity : null;
  const byYear = new Map<number, { label: string | null; value: number | null }>();
  if (metric === "netProfitMargin") {
    for (const point of financials.operatingRevenue.points) {
      const endingYear = Number(point.periodId);
      byYear.set(fiscalStartYear(point.periodId, entry.fiscalStart), {
        label: point.label,
        value: netProfitMargin({ attributableProfitSum: attributable.get(endingYear) ?? null, revenueSum: point.value }),
      });
    }
  }
  const byEndingYear = new Map(inputs.map((input) => [input.endingYear, input]));
  inputs.forEach((input) => {
    const year = fiscalStartYear(String(input.endingYear), entry.fiscalStart);
    if (year < 2014) return;
    if (metric === "netProfitMargin") return;
    let value: number | null = null;
    if (metric === "roic") {
      value = roic({
        operatingIncomeSum: roicIncome.get(input.endingYear) ?? null,
        openingInvestedCapital: investedCapital(byEndingYear.get(input.endingYear - 1)),
        closingInvestedCapital: investedCapital(input),
      });
    } else {
      value = netDebtToEbitda({ debt: input.debt, cash: input.cash, ebitdaSum: input.ebitda });
    }
    byYear.set(year, {
      label: `${input.endingYear}${entry.fiscalStart === 1 ? "年12月期" : "年3月期"}`,
      value,
    });
  });
  const reports = [
    ...new Map([
      ...inputs.flatMap((input) => input.sources.map((source) => [source.label, source.url] as [string, string])),
      ...financials.reports,
      ...(adjusted?.reports ?? []),
    ].map((report) => [report[1], report] as const)).values(),
  ];
  return {
    entry,
    ...(adjusted ? { metricLabel: adjustedRoicBasis } : {}),
    note: (adjusted ? "分子には会社公表の調整後営業利益を使用する当サイトの概算で、会社公表ROICとは異なります。" : "") + (ratioDefinitionNotes[entry.slug] ?? ""),
    reports,
    byYear,
  };
}

export function annualComparison(
  metric: AnnualComparisonKey,
  entries = companyPageEntries,
): AnnualComparisonDetail {
  const sources: AnnualSource[] = [];
  for (const entry of entries) {
    if (isRatioKey(metric)) {
      const source = ratioSource(metric, entry);
      if (source) sources.push(source);
      continue;
    }
    const annual = findAnnual(metric, entry);
    if (!annual) continue;
    const byYear = new Map<number, { label: string | null; value: number | null }>();
    for (const point of annual.points) {
      const year = fiscalStartYear(point.periodId, entry.fiscalStart);
      byYear.set(year, { label: point.label, value: point.value });
    }
    sources.push({
      entry,
      ...(metric === "operatingIncome" && entry.earnings.adjustedOperatingAnnual
        ? { metricLabel: "調整後営業利益" }
        : {}),
      note: annual.note,
      reports: annual.reports,
      reportDetails: annual.reportDetails,
      byYear,
    });
  }

  const allYears = sources.flatMap((s) => [...s.byYear.keys()]);
  if (allYears.length === 0) {
    return { metric, label: annualComparisonLabels[metric], note: isRatioKey(metric) ? ratioNotes[metric] : "", baseYear: null, years: [], rows: [] };
  }
  const minYear = Math.min(...allYears);
  const maxYear = Math.max(...allYears);
  const years: number[] = [];
  for (let y = minYear; y <= maxYear; y++) years.push(y);

  const sourcesWithValues = sources.filter((source) => [...source.byYear.values()].some((point) => point.value != null));
  let baseYear: number | null = null;
  for (const year of years) {
    const ok = sourcesWithValues.length > 0 && sourcesWithValues.every((s) => {
      const p = s.byYear.get(year);
      if (p?.value == null) return false;
      const a = amountFor(metric, p.value);
      return profitMetricLabels[metric] || isRatioKey(metric) ? true : a > 0;
    });
    if (ok) {
      baseYear = year;
      break;
    }
  }

  const rows: AnnualRow[] = [];
  for (const source of sources) {
    const hasAny = [...source.byYear.values()].some((p) => p.value != null);
    if (!hasAny) continue;
    const baseValue = baseYear == null ? null : source.byYear.get(baseYear)?.value ?? null;
    const profitLabel = profitMetricLabels[metric];
    const lossExcluded = profitLabel != null || metric === "roic" || metric === "netProfitMargin";
    const hasNegative = lossExcluded && years.some((y) => {
      const v = source.byYear.get(y)?.value;
      return v != null && v < 0;
    });
    let reason: string | undefined;
    if (isRatioKey(metric)) {
      const label = annualComparisonLabels[metric];
      if (baseValue == null) reason = `基準年度の${label}が未開示のため指数を算出できません`;
      else if (baseValue <= 0) reason = `基準年度の${label}が0以下のため指数比較の対象外です`;
      else if (hasNegative) reason = `比較期間中に${label}がマイナスの年度があるため指数比較の対象外です`;
    } else if (profitLabel) {
      if (baseValue == null) reason = `基準年度の${profitLabel}が未開示のため指数を算出できません`;
      else if (baseValue <= 0) reason = `基準年度の${profitLabel}が0以下のため指数を算出できません`;
      else if (hasNegative) reason = metric === "operatingIncome"
        ? "比較期間中に営業赤字があるため指数比較の対象外です"
        : "比較期間中に親会社帰属損失があるため指数比較の対象外です";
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
      ...(source.metricLabel ? { metricLabel: source.metricLabel } : {}),
      ticker: source.entry.company.ticker,
      note: source.note,
      reports: source.reports,
      reportDetails: source.reportDetails,
      ...(reason ? { reason } : {}),
      points,
    });
  }

  return {
    metric,
    label: annualComparisonLabels[metric],
    note: isRatioKey(metric) ? ratioNotes[metric] : "",
    baseYear,
    years,
    rows,
  };
}

export function annualPersonnelComparison(entries = companyPageEntries): AnnualComparison {
  const { baseYear, years, rows } = annualComparison("personnel", entries);
  return { baseYear, years, rows };
}
