import { expect, it } from "vitest";
import * as fujitsu from "@/lib/data/companies/fujitsu-quarterly";

const { fujitsuCumulativeRecords } = fujitsu;

it("富士通は継続事業に組み替えた売上と親会社帰属利益を各期の累計で保持する", () => {
  const find = (periodId: string, metricKey: string) => fujitsuCumulativeRecords.find((r) => r.periodId === periodId && r.metricKey === metricKey)?.cumulativeValue;
  expect(find("fy2023-q1", "operatingRevenue")).toBe(734_200);
  expect(find("fy2024-q2", "operatingRevenue")).toBe(1_552_182);
  expect(find("fy2026-q2", "netIncomeAttributableToOwners")).toBe(82_581);
  expect(fujitsuCumulativeRecords).toHaveLength(42);
});

it("当期Q2単独値と組替後の2023年度を使った4期MAを表示用に計算する", () => {
  const revenue = fujitsu.fujitsuQuarterlySeries.find((series) => series.key === "operatingRevenue")!;
  const averages = fujitsu.fujitsuQuarterlyMovingAverageSeries.find((series) => series.key === "operatingRevenue")!;
  expect(revenue.points.find((point) => point.periodId === "fy2026-q2")?.value).toBe(846_981);
  expect(averages.points.find((point) => point.periodId === "fy2024-q1")?.value).toBe((3_476_985 - 734_200 + 759_286) / 4);
});

it("富士通のFCFは連結CFの取得支出を引き累計差分で算出する", () => {
  const point = fujitsu.fujitsuFcfSeries.points.find((item) => item.periodId === "fy2026-q2")!;
  expect(point.value).toBe((129_147 - 78_036) - (226_654 - 29_874));
  expect(point.capitalExpenditures).toBe(78_036 - 29_874);
});
