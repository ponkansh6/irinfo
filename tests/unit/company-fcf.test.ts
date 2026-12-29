import { expect, it } from "vitest";
import { companyPageEntries } from "@/lib/data/companies/company-registry";

function disclosure(slug: string) {
  return companyPageEntries.find((entry) => entry.slug === slug)!.earnings.companyFcf;
}

it.each([
  ["ntt", "住信SBIネット銀行", "260508.pdf#page=34", 171_600, -403_900],
  ["softbank", "LINEヤフー", "sbkk_financial_report_20260511.pdf#page=23", 436_500, 609_200],
] as const)(
  "%sは会社の通期比較表にある億円単位のFCFを一度だけ百万円換算する",
  (slug, scope, page, prior, latest) => {
    const fcf = disclosure(slug);
    expect(fcf).toMatchObject({ status: "reported", period: "通期", originalUnit: "億円" });
    if (fcf.status !== "reported") throw new Error("missing disclosure");
    expect(fcf.scope).toContain(scope);
    expect(fcf.source.url).toContain(page);
    expect(fcf.points).toEqual([
      { label: "2024年度", value: prior },
      { label: "2025年度", value: latest },
    ]);
  },
);

it("KDDIはau金融持株会社を除く基礎FCFの単独四半期列を使い通期・累計・予想列を混ぜない", () => {
  const fcf = disclosure("kddi");
  expect(fcf).toMatchObject({
    status: "reported",
    period: "四半期単独",
    originalUnit: "百万円",
    label: "基礎フリー・キャッシュ・フロー",
  });
  if (fcf.status !== "reported") throw new Error("missing disclosure");
  expect(fcf.scope).toContain("auフィナンシャルホールディングス");
  expect(fcf.source.url).toContain("kddi_261106_data_sN7ynb.pdf#page=3");
  expect(fcf.points.map((point) => point.label)).toEqual([
    "2025年度Q1",
    "2025年度Q2",
    "2025年度Q3",
    "2025年度Q4",
    "2026年度Q1",
    "2026年度Q2",
  ]);
  expect(fcf.points.map((point) => point.value)).toEqual([
    620, 243645, -72243, 282519, 11530, 277138,
  ]);
});

it("楽天では会社の調整済み実績値を確認できなかった範囲を示す", () => {
  expect(disclosure("rakuten")).toMatchObject({
    status: "unavailable",
    note: expect.stringContaining("2026年12月期Q3"),
    source: { url: expect.stringContaining("26Q3Datasheet.xlsx") },
  });
});
