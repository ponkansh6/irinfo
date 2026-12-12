import { describe, expect, it } from "vitest";
import { buildCapitalChartSeries, buildCashChartSeries } from "@/lib/data/companies/capital-chart";
import { nttCapital, nttDebtSources } from "@/lib/data/companies/ntt-capital";
import { rakutenCapital, rakutenDebtSources } from "@/lib/data/companies/rakuten-capital";
import { nttCash } from "@/lib/data/companies/ntt-cash";
import { rakutenCash } from "@/lib/data/companies/rakuten-cash";

const nttPeriods = [
  "fy2024-q1", "fy2024-q2", "fy2024-q3", "fy2024-q4",
  "fy2025-q1", "fy2025-q2", "fy2025-q3", "fy2025-q4",
  "fy2026-q1", "fy2026-q2",
];
const rakutenPeriods = [
  ...nttPeriods.slice(0, 8), "fy2026-q1", "fy2026-q2", "fy2026-q3",
];

describe("capital chart data", () => {
  it("keeps NTT cash-equivalent estimates aligned with the existing quarterly periods", () => {
    expect(nttCash.values).toHaveLength(nttPeriods.length);
    expect(nttCash.values[0]).toBe(1_114_248);
    expect(nttCash.values[5]).toBe(3_318_018);
    expect(nttCash.values[6]).toBe(1_325_404);
    expect(nttCash.values.at(-1)).toBe(1_223_986);
    expect(nttCash.warning).toContain("銀行以外の金融事業分を含みます");
    expect(nttCash.sources.some(({ url }) => url.includes("260205.pdf"))).toBe(true);
  });

  it("keeps Rakuten cash-equivalent residual estimates aligned with quarterly periods", () => {
    expect(rakutenCash.values).toHaveLength(rakutenPeriods.length);
    expect(rakutenCash.values[0]).toBe(175_255);
    expect(rakutenCash.values.at(-1)).toBe(232_771);
    expect(rakutenCash.warning).toContain("参考値");
    expect(rakutenCash.warning).toContain("連結消去");
    expect(rakutenCash.sources.some(({ url }) => url.endsWith("26Q3Datasheet.xlsx"))).toBe(true);
  });

  it("builds one sourced cash chart with the original quarter-end periods", () => {
    const nttChart = buildCashChartSeries(nttCapital, nttCash.values, {
      company: "NTT",
      periodSuffix: "年度",
      rangeLabel: "2024年度Q1〜2026年度Q2",
      latestNote: "2026年度はQ2まで公表済み",
      label: "現金及び現金同等物（銀行事業を除く）",
      note: nttCash.methodology,
      additionalSources: nttCash.sources,
    });
    const rakutenChart = buildCashChartSeries(rakutenCapital, rakutenCash.values, {
      company: "楽天グループ",
      periodSuffix: "年12月期",
      rangeLabel: "2024年12月期Q1〜2026年12月期Q3",
      latestNote: "2026年12月期はQ3まで公表済み",
      label: "現金及び現金同等物（金融5社を除く）",
      note: rakutenCash.methodology,
      additionalSources: rakutenCash.sources,
    });

    expect(nttChart.series.label).toBe("現金及び現金同等物（銀行事業を除く）");
    expect(nttChart.series.points.map(({ periodId }) => periodId)).toEqual(nttPeriods);
    expect(nttChart.series.points.map(({ value }) => value)).toEqual(nttCash.values);
    expect(nttChart.sources.length).toBeGreaterThan(nttPeriods.length);
    expect(rakutenChart.series.label).toBe("現金及び現金同等物（金融5社を除く）");
    expect(rakutenChart.series.points.map(({ periodId }) => periodId)).toEqual(rakutenPeriods);
    expect(rakutenChart.series.points.map(({ value }) => value)).toEqual(rakutenCash.values);
    expect(rakutenChart.sources.length).toBeGreaterThan(rakutenPeriods.length);
  });

  it("keeps NTT debt and equity in order across the bank consolidation change", () => {
    expect(nttCapital.map(({ period }) => period)).toEqual(nttPeriods);
    expect(nttCapital).toHaveLength(10);
    expect(nttCapital[0]).toMatchObject({
      period: "fy2024-q1",
      debt: 10_577_025,
      equity: 9_968_123,
    });
    expect(nttCapital.at(-1)).toMatchObject({
      period: "fy2026-q2",
      debt: 14_931_200,
      equity: 9_905_911,
    });
    expect(nttCapital.map(({ debt }) => debt)).toEqual([
      10_577_025, 9_806_449, 10_979_846, 10_010_077, 12_765_902, 14_456_958,
      13_126_300, 14_053_700, 14_803_000, 14_931_200,
    ]);
    expect(nttCapital.every(({ equity, source }) =>
      equity > 0 && source.startsWith("https://"),
    )).toBe(true);
    expect(nttDebtSources.map(({ url }) => url)).toEqual([
      "https://group.ntt/jp/ir/library/timely_disclosure/2025/pdf/035.pdf#page=2",
      "https://group.ntt/jp/ir/library/timely_disclosure/2026/pdf/016.pdf#page=5",
    ]);
  });

  it("keeps Rakuten non-financial borrowing balances and equity in order with source URLs", () => {
    expect(rakutenCapital.map(({ period }) => period)).toEqual(rakutenPeriods);
    expect(rakutenCapital).toHaveLength(11);
    expect(rakutenCapital[0]).toMatchObject({
      period: "fy2024-q1",
      debt: 1_764_668,
      equity: 852_580,
    });
    expect(rakutenCapital.at(-1)).toMatchObject({
      period: "fy2026-q3",
      debt: 1_576_370,
      equity: 761_393,
    });
    expect(rakutenCapital.map(({ debt }) => debt)).toEqual([
      1_764_668, 2_052_061, 2_150_376, 2_052_809, 1_702_896, 1_547_224,
      1_670_345, 1_598_052, 1_754_905, 1_605_831, 1_576_370,
    ]);
    expect(rakutenCapital.every(({ equity, source }) =>
      equity > 0 && source.startsWith("https://"),
    )).toBe(true);
  });

  it("builds ordered, sourced debt and equity chart series for each company", () => {
    const nttCharts = buildCapitalChartSeries(nttCapital, {
      company: "NTT",
      periodSuffix: "年度",
      rangeLabel: "2024年度Q1〜2026年度Q2",
      latestNote: "2026年度はQ2まで公表済み",
      debtNote: "金融事業を除く。金融事業除外値の一部は参考値。",
      equityNote: "株主資本合計。",
      additionalSources: nttDebtSources,
    });
    const rakutenCharts = buildCapitalChartSeries(rakutenCapital, {
      company: "楽天グループ",
      periodSuffix: "年12月期",
      rangeLabel: "2024年12月期Q1〜2026年12月期Q3",
      latestNote: "2026年12月期はQ3まで公表済み",
      debtNote: "連結貸借対照表の社債及び借入金。リース負債を含む非金融事業総有利子負債とは範囲が異なる。",
      equityNote: "親会社の所有者に帰属する持分合計。",
      additionalSources: rakutenDebtSources,
    });

    for (const [charts, records, expectedLatestLabel] of [
      [nttCharts, nttCapital, "2026年度 Q2"],
      [rakutenCharts, rakutenCapital, "2026年12月期 Q3"],
    ] as const) {
      expect(charts.series.map(({ key, label }) => [key, label])).toEqual([
        ["capital-debt", "有利子負債（金融事業を除く）"],
        ["capital-equity", "自己資本"],
      ]);
      expect(charts.sources).toHaveLength(
        records.length + (charts === nttCharts ? nttDebtSources.length : rakutenDebtSources.length),
      );
      expect(charts.series[0]?.points.map(({ periodId }) => periodId)).toEqual(
        records.map(({ period }) => period),
      );
      expect(charts.series[0]?.points.map(({ value }) => value)).toEqual(
        records.map(({ debt }) => debt),
      );
      expect(charts.series[1]?.points.map(({ value }) => value)).toEqual(
        records.map(({ equity }) => equity),
      );
      expect(charts.series[0]?.points.at(-1)?.label).toBe(expectedLatestLabel);
      expect(charts.series.every(({ sources, unit }) =>
        unit === "百万円" && sources?.length === charts.sources.length,
      )).toBe(true);
      expect(charts.series[0]?.chart.latestNote).toContain("Q");
    }
  });
});
