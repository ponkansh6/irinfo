import { describe, expect, it } from "vitest";
import { availableAnnualMetrics, fiscalStartYear } from "@/lib/data/annual-selector";
import type { AnnualSeries } from "@/lib/data/quarterly";

function annual(value: number | null): AnnualSeries {
  return {
    points: [{ periodId: "2026", label: "2026年3月期", value }],
    note: "",
    reports: [],
  };
}

describe("availableAnnualMetrics", () => {
  it("欠測のみの系列を省き、0を含む系列と人件費を指標順で返す", () => {
    const metrics = availableAnnualMetrics(
      {
        operatingIncome: annual(0),
        operatingRevenue: annual(1),
        capitalExpenditures: annual(null),
      },
      annual(-4),
    );
    expect(metrics.map(({ key }) => key)).toEqual([
      "operatingRevenue",
      "operatingIncome",
      "personnel",
    ]);
    expect(metrics[2].series.points[0].value).toBe(-4);
  });

  it("調整後営業利益は売上の次に入り、全欠測なら出さず0は残す", () => {
    expect(availableAnnualMetrics(
      { operatingRevenue: annual(1), netIncomeAttributableToOwners: annual(2) },
      undefined,
      annual(0),
    ).map(({ key }) => key)).toEqual([
      "operatingRevenue", "adjustedOperatingIncome", "netIncomeAttributableToOwners",
    ]);
    expect(availableAnnualMetrics({ operatingRevenue: annual(1) }, undefined, annual(null))
      .map(({ key }) => key)).toEqual(["operatingRevenue"]);
  });

  it("人件費だけでも選択でき、全欠測のときは候補を出さない", () => {
    expect(availableAnnualMetrics({}, annual(-1)).map(({ key }) => key)).toEqual(["personnel"]);
    expect(availableAnnualMetrics({ operatingIncome: annual(null) })).toEqual([]);
  });
});

it("3月期だけ期首年にそろえ、不正な年次IDは検出する", () => {
  expect(fiscalStartYear("2026", 4)).toBe(2025);
  expect(fiscalStartYear("2025", 1)).toBe(2025);
  expect(() => fiscalStartYear("fy2025-q1", 4)).toThrow(/periodId/);
});
