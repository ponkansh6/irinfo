import { expect, it } from "vitest";
import { calendar, indexPoints } from "@/lib/data/ma-index";
import { comparison } from "@/lib/data/ma-comparison";
import { companyPageEntries } from "@/lib/data/companies/company-registry";

it("aligns fiscal quarters to January 2024", () => {
  expect(calendar("fy2023-q4", 4)).toBe(8096);
  expect(calendar("fy2024-q1", 1)).toBe(8096);
  expect(calendar("fy2024-q1", 4)).toBe(8097);
  expect(() => calendar("fy2024-q5", 4)).toThrow();
});
it("uses trailing averages and only shared metrics", () => {
  const rows = comparison();
  const base = (id: string) => rows.find((r) => r.id === id)?.base;
  expect(base("ntt:operatingRevenue")).toBe(3343642.25);
  expect(base("rakuten:operatingRevenue")).toBe(527326);
  expect(base("rakuten:operatingIncome")).toBeNull();
  expect(base("ntt:adjusted")).toBe(740168.75);
  expect(base("softbank:capitalExpenditures")).toBe(138518.5);
  expect(base("kddi:operatingCashFlow")).toBe(426624.5);
  expect(rows.some((r) => /segment|freeCashFlow|finance-net/i.test(r.id))).toBe(
    false,
  );
});

it("keeps losses after a positive base and leaves gaps", () => {
  const points = [80, 100, null, -20].map((value, i) => ({
    periodId: "fy2024-q" + (i + 1),
    value,
  }));
  expect(indexPoints(points, 1).points.map((p) => p?.index)).toEqual([
    100,
    125,
    undefined,
    -25,
  ]);
  for (const value of [0, -80, null, Infinity]) {
    expect(indexPoints([{ ...points[0], value }], 1).base).toBeNull();
  }
  expect(() => indexPoints([...points, points[0]], 1)).toThrow();
});

it("checks actual tax and expense bases, including a new company with a tax benefit", () => {
  const rows = comparison();
  for (const slug of ["ntt", "rakuten", "kddi", "softbank"]) {
    expect(rows.find((r) => r.id === slug + ":incomeTax")?.reason).toBe(
      "基準値がマイナス",
    );
  }
  for (const slug of ["kddi", "softbank"])
    for (const key of ["costOfSales", "sga"]) {
      expect(rows.find((r) => r.id === slug + ":" + key)?.reason).toBe(
        "基準値がマイナス",
      );
    }
  const sample = companyPageEntries.find((c) => c.slug === "rakuten")!;
  const fifth = {
    ...sample,
    slug: "sample",
    earnings: {
      ...sample.earnings,
      earningsAdjustmentQuarterlyMovingAverageSeries:
        sample.earnings.earningsAdjustmentQuarterlyMovingAverageSeries!.map(
          (s) => ({ ...s, points: s.points.map((p) => ({ ...p, value: 25 })) }),
        ),
    },
  };
  const extra = comparison([...companyPageEntries, fifth]);
  expect(extra.find((r) => r.id === "sample:incomeTax")?.base).toBe(25);
  expect(extra.filter((r) => r.key === "operatingRevenue")).toHaveLength(5);
});
