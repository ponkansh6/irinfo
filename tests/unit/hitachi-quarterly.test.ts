import { expect, it } from "vitest";
import * as hitachi from "@/lib/data/companies/hitachi-quarterly";
import { companyPageEntries } from "@/lib/data/companies/company-registry";
const { hitachiCumulativeRecords } = hitachi;

it("調整後営業利益を独立した公表系列として表示する", () => {
  const series = companyPageEntries.find((entry) => entry.slug === "hitachi")!.earnings.quarterlySeries;
  expect(series.some((item) => item.key === "operatingIncome")).toBe(false);
  const adjusted = companyPageEntries.find((entry) => entry.slug === "hitachi")!.earnings.adjustedOperating?.series[0];
  expect(adjusted?.label).toBe("調整後営業利益");
  expect(adjusted?.points.find((point) => point.periodId === "fy2026-q2")?.value).toBe(348900);
  expect(adjusted?.points).toHaveLength(10);
  expect(adjusted?.points[0]?.periodId).toBe("fy2024-q1");
  expect(adjusted?.points.at(-1)?.periodId).toBe("fy2026-q2");
});

it("日立の売上と帰属利益は累計で保持し、調整後営業利益を通常の営業利益に入れない", () => {
  const find = (periodId: string, metricKey: string) => hitachiCumulativeRecords.find((r) => r.periodId === periodId && r.metricKey === metricKey)?.cumulativeValue;
  expect(find("fy2026-q1", "operatingRevenue")).toBe(2_709_586);
  expect(find("fy2026-q2", "operatingRevenue")).toBe(5_614_028);
  expect(find("fy2026-q2", "netIncomeAttributableToOwners")).toBe(416_621);
  expect(hitachiCumulativeRecords.some((r) => r.metricKey === "operatingIncome")).toBe(false);
  expect(hitachiCumulativeRecords).toHaveLength(28);
});

it("日立のFCFは営業CFから有形・無形資産の取得を引いて単独化する", () => {
  const point = hitachi.hitachiFcfSeries.points.find((item) => item.periodId === "fy2026-q2")!;
  expect(point.value).toBe((798_878 - 191_391 - 75_950) - (496_174 - 94_763 - 36_398));
  expect(point.capitalExpenditures).toBe((191_391 + 75_950) - (94_763 + 36_398));
});
