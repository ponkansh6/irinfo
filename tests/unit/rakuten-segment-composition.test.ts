import { describe, expect, it } from "vitest";
import { rakutenSegmentCompositionSchema } from "@/lib/data/segment-composition";
import {
  rakutenSegmentComposition,
  rakutenSegmentCompositionView,
} from "@/lib/data/companies/rakuten-segments";
import { rakutenKessanSource } from "@/lib/data/companies/rakuten";

describe("rakutenSegmentComposition", () => {
  it("スキーマを通り、3セグメント固定順で両期が並ぶ", () => {
    expect(() => rakutenSegmentCompositionSchema.parse(rakutenSegmentComposition)).not.toThrow();
    expect(rakutenSegmentComposition.unit).toBe("百万円");
    expect(rakutenSegmentComposition.periods.map((p) => p.periodId)).toEqual([
      "fy2025-q3",
      "fy2026-q3",
    ]);
    expect(rakutenSegmentComposition.periods.map((p) => p.periodLabel)).toEqual([
      "2025年12月期 第3四半期（累計）",
      "2026年12月期 第3四半期（累計）",
    ]);
    for (const period of rakutenSegmentComposition.periods) {
      expect(period.segments.map((s) => s.key)).toEqual([
        "internetService",
        "fintech",
        "mobile",
      ]);
      expect(period.segments.map((s) => s.label)).toEqual([
        "インターネットサービス",
        "フィンテック",
        "モバイル",
      ]);
      expect(period.source.url).toBe(rakutenKessanSource.url);
    }
  });

  it("セグメント値が26Q3短信（前期は遡及修正後の比較値）と一致する", () => {
    expect(
      rakutenSegmentComposition.periods.map((p) => p.segments.map((s) => s.revenue)),
    ).toEqual([
      [979_618, 706_780, 341_537],
      [1_003_036, 876_734, 392_958],
    ]);
    expect(
      rakutenSegmentComposition.periods.map((p) => p.segments.map((s) => s.operatingIncome)),
    ).toEqual([
      [50_272, 141_959, -127_105],
      [60_597, 195_719, -99_738],
    ]);
  });

  it("合計は2段照合（内部取引等→Non-GAAP→IFRS）が両期で成立する", () => {
    expect(rakutenSegmentComposition.periods.map((p) => p.totals)).toEqual([
      {
        revenue: 2_027_935,
        internalRevenueAdjustment: -240_300,
        consolidatedRevenue: 1_787_635,
        segmentProfit: 65_126,
        internalProfitAdjustment: -6_774,
        nonGaapOperatingIncome: 58_352,
        nonGaapAdjustments: -57_006,
        operatingIncome: 1_346,
      },
      {
        revenue: 2_272_728,
        internalRevenueAdjustment: -266_610,
        consolidatedRevenue: 2_006_118,
        segmentProfit: 156_578,
        internalProfitAdjustment: -29_636,
        nonGaapOperatingIncome: 126_942,
        nonGaapAdjustments: -37_018,
        operatingIncome: 89_924,
      },
    ]);
    for (const period of rakutenSegmentComposition.periods) {
      const t = period.totals;
      expect(period.segments.reduce((sum, s) => sum + s.revenue, 0)).toBe(t.revenue);
      expect(t.revenue + t.internalRevenueAdjustment).toBe(t.consolidatedRevenue);
      expect(period.segments.reduce((sum, s) => sum + s.operatingIncome, 0)).toBe(t.segmentProfit);
      expect(t.segmentProfit + t.internalProfitAdjustment).toBe(t.nonGaapOperatingIncome);
      expect(t.nonGaapOperatingIncome + t.nonGaapAdjustments).toBe(t.operatingIncome);
    }
  });

  it("照合が崩れたデータや区分順違いをスキーマが拒否する", () => {
    const brokenAdjustment = structuredClone(rakutenSegmentComposition);
    brokenAdjustment.periods[1].totals.nonGaapAdjustments += 1;
    expect(() => rakutenSegmentCompositionSchema.parse(brokenAdjustment)).toThrow();

    const brokenRevenue = structuredClone(rakutenSegmentComposition);
    brokenRevenue.periods[0].segments[0]!.revenue -= 1;
    expect(() => rakutenSegmentCompositionSchema.parse(brokenRevenue)).toThrow();

    const reordered = structuredClone(rakutenSegmentComposition);
    reordered.periods[1].segments.reverse();
    expect(() => rakutenSegmentCompositionSchema.parse(reordered)).toThrow();
  });
});

describe("rakutenSegmentCompositionView", () => {
  it("利益バンドはモバイルの負値をゼロ基準の負側に積む", () => {
    const current = rakutenSegmentCompositionView.periods[1];
    const profitBand = current.bands[1];
    expect(profitBand.label).toBe("セグメント損益");
    expect(profitBand.segments.map((s) => [s.key, s.value, s.start, s.end])).toEqual([
      ["internetService", 60_597, 0, 60_597],
      ["fintech", 195_719, 60_597, 256_316],
      ["mobile", -99_738, 0, -99_738],
    ]);
    expect(profitBand.positiveTotal).toBe(256_316);
    expect(profitBand.negativeTotal).toBe(-99_738);
    expect(profitBand.netTotal).toBe(156_578);
  });

  it("収益バンドは内部取引等を含むセグメント合計がネット値になる", () => {
    const current = rakutenSegmentCompositionView.periods[1];
    expect(current.bands[0].label).toBe("売上収益");
    expect(current.bands[0].netTotal).toBe(2_272_728);
    const prior = rakutenSegmentCompositionView.periods[0];
    expect(prior.bands[1].negativeTotal).toBe(-127_105);
    expect(prior.bands[1].netTotal).toBe(65_126);
  });

  it("viewの注記は内部取引等を含むことと2段照合を明示する", () => {
    expect(rakutenSegmentCompositionView.note).toContain("外部顧客別のセグメント収益を開示していない");
    expect(rakutenSegmentCompositionView.note).toContain("内部取引等");
    expect(rakutenSegmentCompositionView.note).toContain("Non-GAAP調整");
    expect(rakutenSegmentCompositionView.source.url).toBe(rakutenKessanSource.url);
  });
});
