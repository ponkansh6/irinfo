import { expect, it } from "vitest";
import { comparison } from "@/lib/data/ma-comparison";
import { annualComparison } from "@/lib/data/annual-comparison";
import { annualComparisonKeys } from "@/lib/data/comparison-metric-definitions";
import { newCompanySegmentQuarterlySeries } from "@/lib/data/companies/new-company-segment-quarterly";

// 計画「日立・富士通・NECの比較と4期MAの欠測」の棚卸し。
// 指標一覧との直積で数え、返った行だけのループで欠落を見落とさない。
const maKeys = [
  "operatingRevenue", "operatingIncome", "netIncomeAttributableToOwners",
  "operatingExpenses", "capitalExpenditures", "ebitda", "ebitdaDepreciation",
  "roic", "netProfitMargin", "netDebtToEbitda",
] as const;
const slugs = ["hitachi", "fujitsu", "nec"] as const;

it("3社の4期MA比較は10指標×11期の実数が読める（富士通EBITDA系の先頭は理由付き欠測）", () => {
  const rows = comparison();
  for (const slug of slugs) {
    for (const key of maKeys) {
      const row = rows.find((r) => r.id === `${slug}:${key}`);
      expect(row, `${slug}:${key} 行`).toBeDefined();
      expect(row!.points, `${slug}:${key} 枠`).toHaveLength(11);
      const finite = row!.points.filter((point) => point?.value != null && Number.isFinite(point.value));
      if (slug === "fujitsu" && ["ebitda", "ebitdaDepreciation", "netDebtToEbitda"].includes(key)) {
        // 基準期はFY23通期合計由来の窓平均、FY24 Q1〜Q3終点は継続事業の四半期内訳が未確認で欠測
        expect(finite.length, `${slug}:${key}`).toBe(8);
      } else {
        expect(finite, `${slug}:${key}`).toHaveLength(11);
      }
    }
  }
});

it("3社の長期比較は9指標で実数が読める", () => {
  for (const key of annualComparisonKeys) {
    const { rows, years } = annualComparison(key);
    for (const slug of slugs) {
      const row = rows.find((r) => r.slug === slug);
      expect(row, `${slug}:${key} 行`).toBeDefined();
      const finite = row!.points.filter((point) => point.value != null && Number.isFinite(point.value));
      expect(finite.length, `${slug}:${key}`).toBeGreaterThan(0);
      if (key === "roic") {
        expect(finite.length, `${slug}:${key}`).toBe(slug === "nec" ? 11 : 12);
      } else if (key === "netDebtToEbitda") {
        expect(finite.length, `${slug}:${key}`).toBe(slug === "hitachi" ? 8 : slug === "nec" ? 11 : 12);
      } else if (slug === "nec" && key === "personnel") {
        expect(finite.length, `${slug}:${key}`).toBe(11);
      } else {
        expect(finite.length, `${slug}:${key}`).toBe(12);
      }
      expect(row!.points).toHaveLength(years.length);
    }
  }
});

it("事業別利益は単独80点と4期MAの回復状況を数える", () => {
  const major = {
    hitachi: ["digital", "energy", "mobility", "connective"],
    fujitsu: ["services", "hardware"],
    nec: ["itServices", "socialInfrastructure"],
  };
  let standalone = 0;
  let movingAverage = 0;
  for (const [slug, suffixes] of Object.entries(major)) {
    for (const suffix of suffixes) {
      const single = newCompanySegmentQuarterlySeries[slug as "hitachi" | "fujitsu" | "nec"].series
        .find(({ key }) => key.endsWith(suffix))!;
      const average = newCompanySegmentQuarterlySeries[slug as "hitachi" | "fujitsu" | "nec"].movingAverageSeries
        .find(({ key }) => key.endsWith(suffix))!;
      standalone += single.points.filter((point) => point.value !== null).length;
      movingAverage += average.points.filter((point) => point.value !== null).length;
    }
  }
  expect(standalone).toBe(80);
  // 開始時52点。NEC10点・富士通6点回復で68点。日立先頭12点はFY23新区分・新定義値が未確認のため欠測。
  expect(movingAverage).toBe(68);
});

it("指数の基準値・基準年度・対象外理由を記録する", () => {
  const rows = comparison();
  const base = (id: string) => rows.find((row) => row.id === id)?.base;
  const reason = (id: string) => rows.find((row) => row.id === id)?.reason;
  expect(base("hitachi:operatingExpenses")).toBe(2_243_225);
  expect(base("hitachi:operatingIncome")).toBe(188_925);
  expect(base("fujitsu:ebitda")).toBe(281_653 / 4);
  expect(base("fujitsu:ebitdaDepreciation")).toBe(132_327 / 4);
  // 富士通ネットデット/EBITDAは基準期がマイナスのため指数対象外（実数のみ）
  expect(base("fujitsu:netDebtToEbitda")).toBeNull();
  expect(reason("fujitsu:netDebtToEbitda")).toContain("マイナス");
  for (const key of ["roic", "netDebtToEbitda"] as const) {
    expect(annualComparison(key).baseYear, key).toBe(2023);
  }
  const annualReason = annualComparison("netDebtToEbitda").rows
    .find((row) => row.slug === "fujitsu")?.reason;
  expect(annualReason).toContain("0以下");
});
