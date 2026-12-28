import { describe, expect, it } from "vitest";
import {
  buildAnnualFinancialSeries,
  normalizeAnnualFinancialRecords,
  type AnnualFinancialInput,
} from "@/lib/data/companies/annual-financials";

const base = {
  endMonth: 3 as const,
  slug: "test",
  retrievedAt: "2026-12-28",
  sourceName: "有価証券報告書",
  reports: [["2020年3月期", "https://example.com/yuho.pdf"]] as [string, string][],
};

function inputs(rows: Partial<AnnualFinancialInput>[]): AnnualFinancialInput[] {
  return rows.map((row, i) => ({
    periodId: String(2019 + i),
    unit: "百万円",
    revenue: 120,
    income: 30,
    attributableProfit: 10,
    capex: -10,
    ...row,
  }));
}

describe("buildAnnualFinancialSeries", () => {
  it("derives operating expenses as revenue minus signed income", () => {
    const result = buildAnnualFinancialSeries({
      ...base,
      inputs: inputs([
        { revenue: 120, income: -30 },
        { revenue: 120, income: 0 },
        { revenue: 120, income: null },
        { revenue: null, income: 30 },
      ]),
    });
    expect(result.operatingRevenue.points.map((p) => p.value)).toEqual([120, 120, 120, null]);
    expect(result.operatingIncome.points.map((p) => p.value)).toEqual([-30, 0, null, 30]);
    expect(result.operatingExpenses.points.map((p) => p.value)).toEqual([150, 120, null, null]);
  });

  it("converts 億円 and 十億円 once into 百万円 and labels by fiscal year", () => {
    const result = buildAnnualFinancialSeries({
      ...base,
      inputs: [
        { periodId: "2020", unit: "億円", revenue: 12, income: 8, attributableProfit: -2, capex: -4 },
        { periodId: "2021", unit: "十億円", revenue: 1.2, income: 0.8, attributableProfit: 0, capex: -0.4 },
      ],
    });
    expect(result.operatingRevenue.points).toEqual([
      { periodId: "2020", label: "2020年3月期", value: 1200 },
      { periodId: "2021", label: "2021年3月期", value: 1200 },
    ]);
    expect(result.operatingIncome.points.map((p) => p.value)).toEqual([800, 800]);
    expect(result.netIncomeAttributableToOwners.points.map((p) => p.value)).toEqual([-200, 0]);
    expect(result.capitalExpenditures.points.map((p) => p.value)).toEqual([400, 400]);
  });

  it("normalizes capital expenditure outflows to positive amounts, including additional items", () => {
    const result = buildAnnualFinancialSeries({
      ...base,
      inputs: inputs([
        { capex: [-30, -7] },
        { capex: [-30, -7, -2] },
      ]),
    });
    expect(result.capitalExpenditures.points.map((p) => p.value)).toEqual([37, 39]);
    const partial = buildAnnualFinancialSeries({
      ...base,
      inputs: inputs([{ capex: [-30, null] }]),
    });
    expect(partial.capitalExpenditures.points[0]?.value).toBeNull();
  });

  it("sorts years, keeps interior gaps as empty slots, and carries report reference info", () => {
    const result = buildAnnualFinancialSeries({
      ...base,
      inputs: inputs([
        { periodId: "2022", revenue: 300 },
        { periodId: "2020", revenue: 100 },
      ]),
    });
    expect(result.operatingRevenue.points).toEqual([
      { periodId: "2020", label: "2020年3月期", value: 100 },
      { periodId: "2021", label: null, value: null },
      { periodId: "2022", label: "2022年3月期", value: 300 },
    ]);
    expect(result.operatingRevenue.retrievedAt).toBe("2026-12-28");
    expect(result.operatingRevenue.sourceName).toBe("有価証券報告書");
    expect(result.operatingRevenue.reports).toEqual(base.reports);
  });

  it("detects duplicate years, invalid years, and non-finite values with company and period context", () => {
    expect(() =>
      buildAnnualFinancialSeries({
        ...base,
        inputs: inputs([{ periodId: "2020" }, { periodId: "2020" }]),
      }),
    ).toThrow(/test.*2020|2020.*test/);
    expect(() =>
      buildAnnualFinancialSeries({ ...base, inputs: inputs([{ periodId: "20xx" }]) }),
    ).toThrow(/20xx/);
    expect(() =>
      buildAnnualFinancialSeries({ ...base, inputs: inputs([{ revenue: Number.NaN }]) }),
    ).toThrow(/NaN|非有限|有限/);
    expect(() =>
      buildAnnualFinancialSeries({ ...base, inputs: inputs([{ income: Infinity }]) }),
    ).toThrow(/Infinity|非有限|有限/);
    expect(() =>
      buildAnnualFinancialSeries({ ...base, inputs: inputs([{ attributableProfit: Number.NaN }]) }),
    ).toThrow(/NaN|非有限|有限/);
  });
});

describe("normalizeAnnualFinancialRecords", () => {
  it("converts raw inputs into million-yen records with positive capex", () => {
    expect(
      normalizeAnnualFinancialRecords([
        { periodId: "2020", unit: "億円", revenue: 12, income: -3, attributableProfit: null, capex: [-4, -2] },
      ]),
    ).toEqual([{ year: 2020, revenue: 1200, income: -300, attributableProfit: null, capex: 600 }]);
  });
});
