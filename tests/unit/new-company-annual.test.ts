import { expect, it } from "vitest";
import { fujitsuAnnualFinancials, hitachiAnnualFinancials, necAnnualFinancials } from "@/lib/data/companies/new-company-annual";

it("NECの年次実績は決算期末年と取得支出を対応させる", () => {
  const byYear = (key: "operatingRevenue" | "capitalExpenditures", year: string) => necAnnualFinancials[key].points.find((point) => point.periodId === year)?.value;
  expect(byYear("operatingRevenue", "2015")).toBe(2_935_517);
  expect(byYear("operatingRevenue", "2026")).toBe(3_582_733);
  expect(byYear("capitalExpenditures", "2026")).toBe(70_325 + 21_231);
  expect(byYear("capitalExpenditures", "2015")).toBe(42_461 + 8_974);
});

it("富士通の年次利益は組替後の継続事業を使い、取得支出は連結CFを使う", () => {
  expect(fujitsuAnnualFinancials.operatingRevenue.points.find((p) => p.periodId === "2024")?.value).toBe(3_476_985);
  expect(fujitsuAnnualFinancials.operatingIncome.points.find((p) => p.periodId === "2025")?.value).toBe(265_089);
  expect(fujitsuAnnualFinancials.capitalExpenditures.points.find((p) => p.periodId === "2026")?.value).toBe(108_977);
  expect(fujitsuAnnualFinancials.operatingRevenue.points.find((p) => p.periodId === "2015")?.value).toBe(4_753_210);
});

it("日立の年次系列は調整後営業利益を共通の営業利益として扱わない", () => {
  expect(hitachiAnnualFinancials.operatingRevenue.points.find((p) => p.periodId === "2015")?.value).toBe(9_774_930);
  expect(hitachiAnnualFinancials.netIncomeAttributableToOwners.points.find((p) => p.periodId === "2026")?.value).toBe(802_368);
  expect(hitachiAnnualFinancials.operatingIncome.points.every((p) => p.value === null)).toBe(true);
  expect(hitachiAnnualFinancials.capitalExpenditures.points.find((p) => p.periodId === "2015")?.value).toBe(358_141 + 128_808);
});


it("日立の年間営業費用は売上収益−調整後営業利益で12期そろう", () => {
  const expenses = hitachiAnnualFinancials.operatingExpenses;
  expect(expenses.points).toHaveLength(12);
  expect(expenses.points.every((p) => typeof p.value === "number")).toBe(true);
  expect(expenses.points.find((p) => p.periodId === "2024")?.value).toBe(9_728_716 - 755_816);
  expect(expenses.points.find((p) => p.periodId === "2026")?.value).toBe(10_586_781 - 1_199_275);
  expect(expenses.note).toContain("調整後営業利益");
  // 共通営業利益は欠測のまま。
  expect(hitachiAnnualFinancials.operatingIncome.points.every((p) => p.value === null)).toBe(true);
});
