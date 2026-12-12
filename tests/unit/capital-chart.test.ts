import { describe, expect, it } from "vitest";
import { buildCapitalChartSeries } from "@/lib/data/companies/capital-chart";
import { nttCapital } from "@/lib/data/companies/ntt-capital";
import { rakutenCapital } from "@/lib/data/companies/rakuten-capital";

const nttPeriods = [
  "fy2024-q1", "fy2024-q2", "fy2024-q3", "fy2024-q4",
  "fy2025-q1", "fy2025-q2", "fy2025-q3", "fy2025-q4",
  "fy2026-q1", "fy2026-q2",
];
const rakutenPeriods = [
  ...nttPeriods.slice(0, 8), "fy2026-q1", "fy2026-q2", "fy2026-q3",
];

describe("ROIC capital chart data", () => {
  it("keeps NTT quarter-end balances in order with values and source URLs", () => {
    expect(nttCapital.map(({ period }) => period)).toEqual(nttPeriods);
    expect(nttCapital).toHaveLength(10);
    expect(nttCapital[0]).toMatchObject({
      period: "fy2024-q1",
      debt: 10_577_025,
      equity: 9_968_123,
    });
    expect(nttCapital.at(-1)).toMatchObject({
      period: "fy2026-q2",
      debt: 17_496_211,
      equity: 9_905_911,
    });
    expect(nttCapital.every(({ debt, equity, source }) =>
      debt > 0 && equity > 0 && source.startsWith("https://"),
    )).toBe(true);
  });

  it("keeps Rakuten quarter-end balances in order with values and source URLs", () => {
    expect(rakutenCapital.map(({ period }) => period)).toEqual(rakutenPeriods);
    expect(rakutenCapital).toHaveLength(11);
    expect(rakutenCapital[0]).toMatchObject({
      period: "fy2024-q1",
      debt: 5_097_737,
      equity: 852_580,
    });
    expect(rakutenCapital.at(-1)).toMatchObject({
      period: "fy2026-q3",
      debt: 4_264_770,
      equity: 761_393,
    });
    expect(rakutenCapital.every(({ debt, equity, source }) =>
      debt > 0 && equity > 0 && source.startsWith("https://"),
    )).toBe(true);
  });

  it("builds ordered, sourced debt and equity chart series for each company", () => {
    const nttCharts = buildCapitalChartSeries(nttCapital, {
      company: "NTT",
      periodSuffix: "年度",
      rangeLabel: "2024年度Q1〜2026年度Q2",
      latestNote: "2026年度はQ2まで公表済み",
      debtNote: "短期借入債務と長期借入債務の合計。",
      equityNote: "株主資本合計。",
    });
    const rakutenCharts = buildCapitalChartSeries(rakutenCapital, {
      company: "楽天グループ",
      periodSuffix: "年12月期",
      rangeLabel: "2024年12月期Q1〜2026年12月期Q3",
      latestNote: "2026年12月期はQ3まで公表済み",
      debtNote: "連結貸借対照表上の借入金等。",
      equityNote: "親会社の所有者に帰属する持分合計。",
    });

    for (const [charts, records, expectedLatestLabel] of [
      [nttCharts, nttCapital, "2026年度 Q2"],
      [rakutenCharts, rakutenCapital, "2026年12月期 Q3"],
    ] as const) {
      expect(charts.series.map(({ key, label }) => [key, label])).toEqual([
        ["capital-debt", "有利子負債"],
        ["capital-equity", "自己資本（ROIC用）"],
      ]);
      expect(charts.sources).toHaveLength(records.length);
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
        unit === "百万円" && sources?.length === records.length,
      )).toBe(true);
      expect(charts.series[0]?.chart.latestNote).toContain("Q");
    }
  });
});
