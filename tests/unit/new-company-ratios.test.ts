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

it("日立の概算ROICは四半期合計と通期公表値の精度をそれぞれ保つ", () => {
  const averageCapital = (2_213_348 + 4_942_854 + 1_180_022 + 5_703_705) / 2;
  const ma = comparison().find((r) => r.id === "hitachi:roic")!;
  expect(ma.base).toBeCloseTo(755_700 * 0.7 / averageCapital * 100, 10);
  expect(ma.points.filter(Boolean)).toHaveLength(11);
  expect(ma.points[0]?.index).toBe(100);
  expect(ma.sources.some((s) => s.label.includes("決算補足資料"))).toBe(true);
  const annual = annualComparison("roic").rows.find((r) => r.slug === "hitachi")!;
  expect(annual.points.filter((p) => p.value !== null).map((p) => p.year)).toEqual([2023, 2024, 2025]);
  const base = annual.points.find((p) => p.year === 2023)!;
  expect(base.value).toBeCloseTo(755_816 * 0.7 / averageCapital * 100, 10);
  expect(base.index).toBe(100);
  expect(annual.note).toContain("調整後営業利益");
  expect(annual.note).toContain("リース負債");
});
