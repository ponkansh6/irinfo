import { expect, it } from "vitest";
import { hitachiAdjustedOperatingAnnual } from "@/lib/data/companies/hitachi-adjusted-annual";
import { annualComparison } from "@/lib/data/annual-comparison";

it("日立の調整後営業利益の年次系列は原表値と出典を持つ", () => {
  const points = hitachiAdjustedOperatingAnnual.points;
  expect(points).toHaveLength(12);
  expect(new Set(points.map((point) => point.periodId)).size).toBe(12);
  expect(points[0]).toMatchObject({ periodId: "2015", value: 641325 });
  expect(points[6]).toMatchObject({ periodId: "2021", value: 495180 });
  expect(points.at(-1)).toMatchObject({ periodId: "2026", value: 1199275 });
  expect(points.every((point) => point.value !== null)).toBe(true);
  // 有効値のある全期間を出典が覆う。
  const covered = new Set(
    (hitachiAdjustedOperatingAnnual.reportDetails ?? []).flatMap((detail) =>
      detail.periods.split("・").map((period) => period.replace("年3月期", "")),
    ),
  );
  for (const point of points) expect(covered.has(point.periodId)).toBe(true);
});

it("長期比較の営業利益に日立が調整後営業利益として入る", () => {
  const result = annualComparison("operatingIncome");
  expect(result.baseYear).toBe(2015);
  const hitachi = result.rows.find((row) => row.slug === "hitachi")!;
  expect(hitachi).toBeDefined();
  expect(hitachi.metricLabel).toBe("調整後営業利益");
  expect(hitachi.points.find((point) => point.year === 2014)?.value).toBe(641325);
  expect(hitachi.points.find((point) => point.year === 2015)?.index).toBe(100);
  expect(hitachi.points.find((point) => point.year === 2025)?.value).toBe(1199275);
  expect(hitachi.reason).toBeUndefined();
  // 他社の基準年度と指数は不変。
  expect(result.rows.find((row) => row.slug === "ntt")?.points.find((point) => point.year === 2015)?.index).toBe(100);
});

it("日立の年間営業費用は同じ年度の売上収益から調整後営業利益を引く", () => {
  const row = annualComparison("operatingExpenses").rows.find((r) => r.slug === "hitachi")!;
  expect(row).toBeDefined();
  expect(row.points.filter((p) => p.value !== null)).toHaveLength(12);
  expect(row.points.find((p) => p.year === 2023)?.value).toBe(8_972_900);
  expect(row.points.find((p) => p.year === 2025)?.value).toBe(9_387_506);
  expect(row.note).toContain("売上収益 − 調整後営業利益");
  expect(row.reports).toEqual(hitachiAdjustedOperatingAnnual.reports);
});
