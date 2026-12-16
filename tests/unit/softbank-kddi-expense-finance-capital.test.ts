import { describe, expect, it } from "vitest";
import { companyPageEntries } from "@/lib/data/companies/company-registry";
import {
  softbankExpenseQuarterlyMovingAverageSeries,
  softbankExpenseQuarterlySeries,
} from "@/lib/data/companies/softbank-expense-quarterly";
import {
  kddiExpenseQuarterlyMovingAverageSeries,
  kddiExpenseQuarterlySeries,
} from "@/lib/data/companies/kddi-expense-quarterly";
import {
  softbankAdjustedInterestMovingAverageSeries,
  softbankAdjustedInterestSeries,
  softbankEarningsAdjustmentQuarterlyData,
} from "@/lib/data/companies/softbank-earnings-adjustment";
import {
  kddiAdjustedInterestMovingAverageSeries,
  kddiAdjustedInterestSeries,
  kddiEarningsAdjustmentQuarterlyData,
} from "@/lib/data/companies/kddi-earnings-adjustment";
import { softbankCapital } from "@/lib/data/companies/softbank-capital";
import { kddiCapital } from "@/lib/data/companies/kddi-capital";

function values(series: readonly { points: readonly { value: number | null }[] }[], index: number) {
  return series[index].points.map((point) => point.value);
}

describe("ソフトバンク・KDDI 営業費用", () => {
  it("ソフトバンクは売上原価・販管費を負値の単独四半期値で10期表示する", () => {
    expect(softbankExpenseQuarterlySeries.map((s) => s.label)).toEqual(["売上原価", "販売費及び一般管理費"]);
    expect(values(softbankExpenseQuarterlySeries, 0)).toEqual([
      -762_330, -812_086, -865_784, -943_915, -837_929, -883_471, -926_473, -1_006_812, -926_009, -1_033_307,
    ]);
    expect(values(softbankExpenseQuarterlySeries, 1).at(-1)).toBe(-610_980);
    // Q1+Q2単独 = 中間累計（計画書照合点）
    expect(-(-926_009 + -1_033_307)).toBe(1_959_316);
    expect(softbankExpenseQuarterlySeries[0].points[0].label).toBe("2025年3月期 Q1");
    expect(softbankExpenseQuarterlySeries[0].chart.yearGroups.map((g) => g.label)).toEqual(["2025", "2026", "2027"]);
    expect(softbankExpenseQuarterlySeries[0].chart.yearGroups.map((g) => [g.startIndex, g.endIndex])).toEqual([[0, 4], [4, 8], [8, 10]]);
  });

  it("ソフトバンク費用MAは履歴4期から算出する", () => {
    expect(values(softbankExpenseQuarterlyMovingAverageSeries, 0)[0]).toBeCloseTo(-799_811);
    expect(softbankExpenseQuarterlyMovingAverageSeries.map((s) => s.key)).toEqual(
      softbankExpenseQuarterlySeries.map((s) => s.key),
    );
  });

  it("KDDIは訂正後の累計から単独化する", () => {
    expect(kddiExpenseQuarterlySeries.map((s) => s.label)).toEqual(["売上原価", "販売費及び一般管理費"]);
    expect(values(kddiExpenseQuarterlySeries, 0)).toEqual([
      -752_568, -811_063, -855_920, -924_104, -800_256, -848_714, -880_568, -951_741, -835_234, -885_583,
    ]);
    expect(-(-835_234 + -885_583)).toBe(1_720_817);
    expect(values(kddiExpenseQuarterlySeries, 1).at(-1)).toBe(-444_522);
    expect(values(kddiExpenseQuarterlyMovingAverageSeries, 0)[0]).toBeCloseTo(-(799_364 + 851_848 + 901_947 + 752_568) / 4);
  });
});

describe("ソフトバンク・KDDI 金融・税", () => {
  it("ソフトバンク金融純額・法人税は符号付き寄与額", () => {
    const [finance, tax] = softbankEarningsAdjustmentQuarterlyData.quarterlySeries;
    expect(finance.label).toBe("金融収益・費用");
    expect(values([finance], 0).at(-1)).toBe(40_106);
    expect(values([finance], 0).at(-2)).toBe(-19_827);
    expect(values([tax], 0).at(-1)).toBe(-121_622);
    expect(finance.chart.yearGroups.map((g) => g.label)).toEqual(["2025", "2026", "2027"]);
    expect(finance.points[0].label).toBe("2025年3月期 Q1");
    const ma = softbankEarningsAdjustmentQuarterlyData.movingAverageSeries[0];
    expect(ma.points[0].value).not.toBeNull();
  });

  it("KDDI金融純額・法人税は符号付き寄与額", () => {
    const [finance, tax] = kddiEarningsAdjustmentQuarterlyData.quarterlySeries;
    expect(values([finance], 0).at(-1)).toBe(-9_893);
    expect(values([finance], 0).at(-2)).toBe(-5_689);
    expect(values([tax], 0).at(-1)).toBe(-99_362);
    expect(finance.chart.yearGroups.map((g) => g.label)).toEqual(["2025", "2026", "2027"]);
  });

  it("ソフトバンク調整後支払利息は現金支払額ベースでリース金利を控除する", () => {
    const [series] = softbankAdjustedInterestSeries;
    expect(series.label).toBe("調整後支払利息（推計）");
    expect(series.note).toContain("現金支払額");
    expect(values([series], 0)).toHaveLength(10);
    expect(values([series], 0).at(-1)).toBeCloseTo(-26_991.25);
    expect(values([series], 0)[0]).toBeCloseTo(-12_299.75);
    expect(softbankAdjustedInterestMovingAverageSeries[0].points[0].value).not.toBeNull();
  });

  it("KDDI調整後支払利息は支払利息からリース金利を控除する", () => {
    const [series] = kddiAdjustedInterestSeries;
    expect(values([series], 0).at(-1)).toBeCloseTo(-9_813.25);
    expect(values([series], 0)[0]).toBeCloseTo(-1_725.75);
    expect(kddiAdjustedInterestMovingAverageSeries[0].points[0].value).not.toBeNull();
  });
});

describe("ソフトバンク・KDDI 投下資本", () => {
  it("ソフトバンク負債はデータシート十億円値を百万円換算し自己資本は短信値", () => {
    expect(softbankCapital).toHaveLength(10);
    expect(softbankCapital[0]).toMatchObject({ period: "fy2024-q1", debt: 482_750, equity: 2_352_029 });
    expect(softbankCapital.at(-1)).toMatchObject({ period: "fy2026-q2", debt: 510_500, equity: 3_118_049 });
  });

  it("KDDI負債はauフィナンシャル除く値で自己資本は訂正後短信値", () => {
    expect(kddiCapital).toHaveLength(10);
    expect(kddiCapital[0]).toMatchObject({ period: "fy2024-q1", debt: 2_483_785, equity: 5_201_700 });
    expect(kddiCapital[1].equity).toBe(5_055_432);
    expect(kddiCapital.at(-1)).toMatchObject({ period: "fy2026-q2", debt: 3_551_169, equity: 5_001_786 });
  });

  it("registryに両社の3群7カードが接続される", () => {
    for (const slug of ["softbank", "kddi"]) {
      const entry = companyPageEntries.find((e) => e.slug === slug)!;
      expect(entry.earnings.expenseQuarterlySeries).toHaveLength(2);
      expect(entry.earnings.earningsAdjustmentQuarterlySeries).toHaveLength(3);
      expect(entry.earnings.earningsAdjustmentQuarterlySeries?.at(-1)?.label).toBe("調整後支払利息（推計）");
      expect(entry.earnings.capitalQuarterlySeries).toHaveLength(2);
      expect(entry.earnings.capitalQuarterlySeries?.[0].points[0].label).toContain("2025年3月期");
      expect(entry.earnings.capitalQuarterlySeries?.[0].chart.yearGroups.map((g) => g.label)).toEqual(["2025", "2026", "2027"]);
    }
    const softbank = companyPageEntries.find((e) => e.slug === "softbank")!;
    expect(softbank.earnings.capitalQuarterlySeries?.[0].label).toContain("LINEヤフーグループ、PayPay等除く");
    expect(softbank.earnings.capitalContext?.methodology).toContain("十億円");
  });
});
