import { expect, it } from "vitest";
import { fujitsuAnnualFinancials, hitachiAnnualFinancials, necAnnualFinancials } from "@/lib/data/companies/new-company-annual";

it("NECの年次実績は決算期末年と取得支出を対応させる", () => {
  const byYear = (key: "operatingRevenue" | "capitalExpenditures", year: string) => necAnnualFinancials[key].points.find((point) => point.periodId === year)?.value;
  expect(byYear("operatingRevenue", "2015")).toBe(2_935_517);
  expect(byYear("operatingRevenue", "2026")).toBe(3_582_733);
  expect(byYear("capitalExpenditures", "2026")).toBe(70_325 + 21_231);
  expect(byYear("capitalExpenditures", "2015")).toBeNull();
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
