import { expect, it } from "vitest";
import { quarterlyRatioBalances } from "@/lib/data/companies/comparison-ratio-inputs";
import { comparison } from "@/lib/data/ma-comparison";
import { annualComparison } from "@/lib/data/annual-comparison";

it("NECの有利子負債は社債・借入金とリース負債の流動・非流動を合算する", () => {
  const current = quarterlyRatioBalances.nec.find((item) => item.period === "fy2026-q2")!;
  expect(current).toMatchObject({ debt: 271549 + 52096 + 325518 + 125560, equity: 2253990, cash: 435790 });
  const rows = comparison();
  expect(rows.find((row) => row.id === "nec:roic")?.base).toEqual(expect.any(Number));
  expect(rows.find((row) => row.id === "nec:netDebtToEbitda")?.base).toEqual(expect.any(Number));
});

it("日立の営業利益が欠測でも純利益率とネットデット倍率を算出する", () => {
  const rows = comparison();
  expect(rows.find((row) => row.id === "hitachi:netProfitMargin")?.base).toEqual(expect.any(Number));
  expect(rows.find((row) => row.id === "hitachi:netDebtToEbitda")?.base).toEqual(expect.any(Number));
  expect(rows.find((row) => row.id === "hitachi:roic")?.base ?? null).toBeNull();
});

it("富士通の連結負債と純利益率、ROICを計算する", () => {
  const balance = quarterlyRatioBalances.fujitsu.find((item) => item.period === "fy2026-q2")!;
  expect(balance).toMatchObject({ debt: 40487 + 86050, cash: 413389, equity: 2042743 });
  expect(comparison().find((row) => row.id === "fujitsu:netProfitMargin")?.base).toEqual(expect.any(Number));
  expect(comparison().find((row) => row.id === "fujitsu:roic")?.base).toEqual(expect.any(Number));
});

it("新3社の年次比率は取得できた決算期を表示する", () => {
  for (const slug of ["hitachi", "nec", "fujitsu"]) {
    const margin = annualComparison("netProfitMargin").rows.find((row) => row.slug === slug);
    expect(margin?.points.find((point) => point.year === 2014)?.value).toEqual(expect.any(Number));
    const debt = annualComparison("netDebtToEbitda").rows.find((row) => row.slug === slug);
    expect(debt?.points.find((point) => point.year === 2025)?.value).toEqual(expect.any(Number));
  }
  const annualDebt = annualComparison("netDebtToEbitda");
  expect(annualDebt.baseYear).toBe(2023);
  expect(annualDebt.rows.find((row) => row.slug === "fujitsu")?.points.find((point) => point.year === 2023)?.value).toEqual(expect.any(Number));
});
