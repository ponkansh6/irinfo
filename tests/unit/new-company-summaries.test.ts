import { expect, it } from "vitest";
import { newCompanySummaries } from "@/lib/data/companies/new-company-summaries";

it("3社の2026年度中間期の累計売上を公式短信の数値で保持する", () => {
  expect(newCompanySummaries.map(({ company, summary }) => [
    company.slug,
    summary.metrics.find((metric) => metric.key === "operatingRevenue")?.value,
  ])).toEqual([["hitachi", 5_614_028], ["nec", 1_753_857], ["fujitsu", 1_626_358]]);
});

it("営業利益と親会社帰属利益を各社の原資料に沿って区別する", () => {
  const metrics = (slug: string) => newCompanySummaries.find(({ company }) => company.slug === slug)!.summary.metrics;
  expect(metrics("hitachi").find(({ key }) => key === "operatingIncome")?.value).toBeNull();
  expect(metrics("hitachi").find(({ key }) => key === "netIncomeAttributableToOwners")?.value).toBe(416_621);
  expect(metrics("nec").find(({ key }) => key === "operatingIncome")?.value).toBe(146_154);
  expect(metrics("nec").find(({ key }) => key === "netIncomeAttributableToOwners")?.value).toBe(116_439);
  expect(metrics("fujitsu").find(({ key }) => key === "operatingIncome")?.value).toBe(107_602);
  expect(metrics("fujitsu").find(({ key }) => key === "netIncomeAttributableToOwners")?.value).toBe(82_581);
});

it("損益計算書の費用と調整額を営業利益・帰属利益まで照合する", () => {
  for (const slug of ["nec", "fujitsu"]) {
    const summary = newCompanySummaries.find(({ company }) => company.slug === slug)!.summary;
    const metric = (key: string) => summary.metrics.find((item) => item.key === key)!.value!;
    const breakdown = summary.profitBreakdown!;
    const operating = metric("operatingRevenue") + breakdown.operating.reduce((sum, item) => sum + item.value, 0);
    expect(operating).toBe(metric("operatingIncome"));
    expect(operating + breakdown.attributable.reduce((sum, item) => sum + item.value, 0)).toBe(metric("netIncomeAttributableToOwners"));
  }
  const hitachi = newCompanySummaries.find(({ company }) => company.slug === "hitachi")!.summary;
  expect(hitachi.metrics.find(({ key }) => key === "adjustedOperatingIncome")?.value).toBe(643_260);
  expect(hitachi.profitBreakdown).toBeUndefined();
});
