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

it("日立のROICは調整後営業利益ベースの概算として区別して算出する", () => {
  const rows = comparison();
  expect(rows.find((row) => row.id === "hitachi:netProfitMargin")?.base).toEqual(expect.any(Number));
  expect(rows.find((row) => row.id === "hitachi:netDebtToEbitda")?.base).toEqual(expect.any(Number));
  const roicRow = rows.find((row) => row.id === "hitachi:roic")!;
  expect(roicRow.label).toBe("ROIC（概算・調整後営業利益ベース）");
  expect(roicRow.metricLabel).toBe("調整後営業利益ベース");
  // 他社のROIC表示名は従来どおり。
  expect(rows.find((row) => row.id === "nec:roic")?.label).toBe("ROIC（概算）");
  // 年次ROICはFY14〜25（期首年2014〜2025）の12点、分子は年次調整後営業利益。
  const annual = annualComparison("roic").rows.find((row) => row.slug === "hitachi")!;
  expect(annual.metricLabel).toBe("調整後営業利益ベース");
  const values = annual.points.filter((point) => point.value != null);
  expect(values.map((point) => point.year)).toEqual([2014, 2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025]);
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
  // 年次履歴延長により2014年度から表示する（基準年度2023は不変）。
  expect(annual.points.filter((p) => p.value !== null).map((p) => p.year)).toEqual([2014, 2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025]);
  const base = annual.points.find((p) => p.year === 2023)!;
  expect(base.value).toBeCloseTo(755_816 * 0.7 / averageCapital * 100, 10);
  expect(base.index).toBe(100);
  expect(annual.note).toContain("調整後営業利益");
  expect(annual.note).toContain("リース負債");
});

it("富士通FY23年次EBITDAは継続事業の281,653で、基準期MAは年次合計由来の窓平均", () => {
  const rows = comparison();
  const ebitda = rows.find((row) => row.id === "fujitsu:ebitda")!;
  // 基準期（2024年1〜3月）はFY23通期合計281,653÷4。FY24 Q1〜Q3終点は欠測のまま。
  expect(ebitda.points[0]?.value).toBe(281653 / 4);
  expect(ebitda.points[0]?.index).toBe(100);
  expect(ebitda.points.slice(1, 4).every((point) => point?.value == null)).toBe(true);
  expect(ebitda.points.filter((point) => point?.value != null)).toHaveLength(8);
  const depreciation = rows.find((row) => row.id === "fujitsu:ebitdaDepreciation")!;
  expect(depreciation.points[0]?.value).toBe(132327 / 4);
  const ratio = rows.find((row) => row.id === "fujitsu:netDebtToEbitda")!;
  expect(ratio.points[0]?.value).toBeCloseTo((245676 - 342139) / 281653, 10);
  expect(ratio.base).toBeNull();
  expect(ratio.reason).toContain("マイナス");
  const annual = annualComparison("netDebtToEbitda").rows.find((row) => row.slug === "fujitsu")!;
  expect(annual.points.find((point) => point.year === 2023)?.value).toBeCloseTo((245676 - 342139) / 281653, 10);
});

it("3社の年次比率履歴を根拠のある範囲まで延長し、基準年は変えない", () => {
  const roic = annualComparison("roic");
  expect(roic.baseYear).toBe(2023);
  const years = (slug: string) => roic.rows.find((row) => row.slug === slug)!.points
    .filter((point) => point.value != null).map((point) => point.year);
  expect(years("hitachi")[0]).toBe(2014);
  expect(years("fujitsu")[0]).toBe(2014);
  expect(years("nec")[0]).toBe(2015);
  const debt = annualComparison("netDebtToEbitda");
  expect(debt.baseYear).toBe(2023);
  const debtYears = (slug: string) => debt.rows.find((row) => row.slug === slug)!.points
    .filter((point) => point.value != null).map((point) => point.year);
  expect(debtYears("hitachi")[0]).toBe(2018);
  expect(debtYears("nec")[0]).toBe(2015);
  expect(debtYears("fujitsu")[0]).toBe(2014);
});
