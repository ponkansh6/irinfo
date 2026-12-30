import { expect, it } from "vitest";
import { newCompanySummaries } from "@/lib/data/companies/new-company-summaries";
import { profitBreakdownSchema } from "@/lib/data/schema";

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
});

it("日立の上期は調整後営業利益を基準に短信の内訳を照合する", () => {
  const summary = newCompanySummaries.find(({ company }) => company.slug === "hitachi")!.summary;
  const metric = (key: string) => summary.metrics.find((item) => item.key === key)!;
  expect(metric("operatingIncome").value).toBeNull();
  expect(metric("adjustedOperatingIncome")).toMatchObject({
    label: "調整後営業利益", value: 643_260, previousValue: 508_043, yoyPercent: 26.6, unit: "百万円",
  });
  expect(summary.metrics.filter(({ key }) => key === "adjustedOperatingIncome")).toHaveLength(1);
  const breakdown = summary.profitBreakdown!;
  expect(breakdown).toMatchObject({
    basisKey: "adjustedOperatingIncome",
    unit: "百万円",
    sourceUrl: "https://www.hitachi.com/content/dam/hitachi/global/ja_jp/press/files/2026/10/1028/2026_2Q.pdf",
    retrievedAt: "2026-12-30",
  });
  expect(breakdown.operating).toEqual([
    { label: "売上原価", value: -3_923_051 },
    { label: "販売費及び一般管理費", value: -1_047_717 },
  ]);
  expect(breakdown.attributable.map(({ label, value }) => [label, value])).toEqual([
    ["その他の収益", 2_630],
    ["その他の費用", -21_437],
    ["金融収益", 22_940],
    ["金融費用", -22_536],
    ["持分法による投資損益", 2_633],
    ["受取利息", 16_132],
    ["支払利息", -13_688],
    ["法人所得税費用", -184_635],
    ["非支配持分への利益配分", -28_678],
  ]);
  const adjusted = metric("operatingRevenue").value! + breakdown.operating.reduce((sum, item) => sum + item.value, 0);
  expect(adjusted).toBe(643_260);
  expect(adjusted + breakdown.attributable.reduce((sum, item) => sum + item.value, 0)).toBe(416_621);
});

it("profitBreakdownSchemaはbasisKeyを保持し未知のキーと値を拒否する", () => {
  const base = {
    unit: "百万円", sourceUrl: "https://example.com/report.pdf", retrievedAt: "2026-12-30",
    operating: [{ label: "売上原価", value: -1 }],
    attributable: [{ label: "法人所得税費用", value: -1 }],
  };
  expect(profitBreakdownSchema.parse({ ...base, basisKey: "adjustedOperatingIncome" }).basisKey)
    .toBe("adjustedOperatingIncome");
  expect(profitBreakdownSchema.parse(base).basisKey).toBeUndefined();
  expect(profitBreakdownSchema.safeParse({ ...base, basisKey: "ebitda" }).success).toBe(false);
  expect(profitBreakdownSchema.safeParse({ ...base, unknownKey: true }).success).toBe(false);
});
