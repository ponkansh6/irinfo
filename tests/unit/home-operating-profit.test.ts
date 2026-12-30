import { expect, it } from "vitest";
import { selectHomeOperatingProfit } from "@/lib/data/home-operating-profit";
import type { FinancialMetric } from "@/lib/data/schema";

const metric = (key: string, value: number | null): FinancialMetric => ({
  key, label: key, value, unit: "百万円",
  sourceUrl: "https://example.com/report.pdf", retrievedAt: "2026-12-30",
});

it("一覧の営業利益セルは共通値を優先し、日立の欠測時だけ調整後を使う", () => {
  expect(selectHomeOperatingProfit("hitachi", [metric("operatingIncome", 0), metric("adjustedOperatingIncome", 10)])?.key)
    .toBe("operatingIncome");
  expect(selectHomeOperatingProfit("hitachi", [metric("operatingIncome", -5), metric("adjustedOperatingIncome", 10)])?.value)
    .toBe(-5);
  expect(selectHomeOperatingProfit("hitachi", [metric("operatingIncome", null), metric("adjustedOperatingIncome", 0)])?.key)
    .toBe("adjustedOperatingIncome");
  expect(selectHomeOperatingProfit("hitachi", [metric("operatingIncome", null), metric("adjustedOperatingIncome", -1)])?.value)
    .toBe(-1);
  // 別会社に調整後値があっても誤採用しない
  expect(selectHomeOperatingProfit("nec", [metric("operatingIncome", null), metric("adjustedOperatingIncome", 10)])?.value)
    .toBeNull();
  expect(selectHomeOperatingProfit("hitachi", [metric("operatingIncome", null)])?.value).toBeNull();
  expect(selectHomeOperatingProfit("hitachi", [])).toBeUndefined();
});
