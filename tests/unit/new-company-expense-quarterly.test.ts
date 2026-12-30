import { expect, it } from "vitest";
import { companyPageEntries } from "@/lib/data/companies/company-registry";

const entry = (slug: string) => companyPageEntries.find((item) => item.slug === slug)!;
const series = (slug: string, key: string) =>
  entry(slug).earnings.expenseQuarterlySeries?.find((item) => item.key === key);
const average = (slug: string, key: string) =>
  entry(slug).earnings.expenseQuarterlyMovingAverageSeries?.find((item) => item.key === key);

it("富士通の売上原価・販管費は累計差分で単独化し、表示は費用の負の寄与で保持する", () => {
  const cost = series("fujitsu", "fujitsu-expense-costOfSales")!;
  const sga = series("fujitsu", "fujitsu-expense-sga")!;
  expect(cost.points).toHaveLength(10);
  // fy2026-q1累計517,255 + q2単独560,939 = 上期累計1,078,194（短信・サマリー一致）
  expect(cost.points.at(-2)?.value).toBe(-517255);
  expect(cost.points.at(-1)?.value).toBe(-560939);
  expect(sga.points.at(-1)?.value).toBe(-230101);
  // fy2023-q1〜q3継続内訳は非開示のため、4期MAはfy2024-q4から
  const ma = average("fujitsu", "fujitsu-expense-costOfSales")!;
  expect(ma.points.slice(0, 3).map(({ value }) => value)).toEqual([null, null, null]);
  expect(ma.points[3]?.value).toBeCloseTo(-(530590 + 531306 + 571327 + 748915) / 4);
});

it("日立の売上原価・販管費は独立開示の累計差分で、共通営業利益は生成しない", () => {
  const cost = series("hitachi", "hitachi-expense-costOfSales")!;
  expect(cost.points.at(-1)?.value).toBe(-(3923051 - 1899913));
  expect(series("hitachi", "hitachi-expense-sga")?.points.at(-1)?.value).toBe(-(1047717 - 515386));
  expect(entry("hitachi").earnings.quarterlySeries.map(({ key }) => key)).not.toContain("operatingIncome");
  expect(average("hitachi", "hitachi-expense-costOfSales")?.points[0]?.value).not.toBeNull();
});

it("NECの既存費用系列を維持し、3社とも人件費系列は1つだけ置く", () => {
  expect(series("nec", "nec-expense-costOfSales")?.points.at(-1)?.value).toBe(-613705);
  for (const slug of ["hitachi", "nec", "fujitsu"]) {
    const personnel = entry(slug).earnings.expenseQuarterlySeries?.filter(({ key }) => key.endsWith("-personnel")) ?? [];
    expect(personnel).toHaveLength(1);
    expect(personnel[0]?.points).toEqual([]);
    expect(personnel[0]?.annual?.points.some(({ value }) => value !== null)).toBe(true);
  }
});

import { annualComparison } from "@/lib/data/annual-comparison";
import { availableAnnualMetrics, personnelAnnual } from "@/lib/data/annual-selector";

it("新3社の人件費は年間指標と長期比較に同じ値で出て、四半期推定値は出ない", () => {
  const comparison = annualComparison("personnel");
  for (const slug of ["hitachi", "nec", "fujitsu"]) {
    const item = entry(slug);
    const annual = personnelAnnual(item.earnings.expenseQuarterlySeries)!;
    expect(availableAnnualMetrics(item.earnings.annualFinancials, annual).map(({ key }) => key)).toContain("personnel");
    const row = comparison.rows.find((candidate) => candidate.slug === slug)!;
    const latest = annual.points.at(-1)!;
    // 長期比較は期首年度（2025年度）で揃え、データは負の寄与のまま（表示時に正へ変換）
    expect(row.points.find(({ year }) => year === 2025)?.value).toBe(latest.value);
    expect(annual.retrievedAt).toBe("2026-12-30");
  }
  // NEC 2015年3月期（2014年度）は欠測のまま
  const necRow = comparison.rows.find((candidate) => candidate.slug === "nec")!;
  expect(necRow.points.find(({ year }) => year === 2014)?.value).toBeNull();
});
