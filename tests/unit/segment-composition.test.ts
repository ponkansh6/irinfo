import { describe, expect, it } from "vitest";
import {
  buildSegmentComposition,
  segmentCompositionSchema,
} from "@/lib/data/segment-composition";
import { nttKessanSource } from "@/lib/data/companies/ntt";

const officialComparison = {
  unit: "百万円",
  periods: [
    {
      periodId: "fy2025-q2",
      periodLabel: "2025年度 第2四半期（中間期累計）",
      segments: [
        { key: "ict", label: "総合ICT", revenue: 2_892_807, operatingIncome: 474_722 },
        { key: "global", label: "グローバル・ソリューション", revenue: 2_247_733, operatingIncome: 268_977 },
        { key: "regional", label: "地域通信", revenue: 1_210_530, operatingIncome: 187_540 },
        { key: "other", label: "その他", revenue: 421_643, operatingIncome: 34_911 },
      ],
      totals: {
        revenue: 6_772_713,
        segmentProfit: 966_150,
        elimination: -21_121,
        operatingIncome: 945_029,
      },
      source: nttKessanSource,
      note: "2026年度第2四半期決算短信の前年同期比較列",
    },
    {
      periodId: "fy2026-q2",
      periodLabel: "2026年度 第2四半期（中間期累計）",
      segments: [
        { key: "ict", label: "総合ICT", revenue: 3_131_242, operatingIncome: 482_052 },
        { key: "global", label: "グローバル・ソリューション", revenue: 2_514_919, operatingIncome: 144_167 },
        { key: "regional", label: "地域通信", revenue: 1_220_807, operatingIncome: 188_247 },
        { key: "other", label: "その他", revenue: 495_186, operatingIncome: 29_502 },
      ],
      totals: {
        revenue: 7_362_154,
        segmentProfit: 843_968,
        elimination: -13_895,
        operatingIncome: 830_073,
      },
      source: nttKessanSource,
      note: "2026年度第2四半期決算短信",
    },
  ],
};

const signedComparison = {
  unit: "百万円",
  periods: [
    {
      periodId: "fy2025-q2",
      periodLabel: "2025年度 第2四半期（中間期累計）",
      segments: [
        { key: "ict", label: "総合ICT", revenue: 400, operatingIncome: 5 },
        { key: "global", label: "グローバル・ソリューション", revenue: 300, operatingIncome: -8 },
        { key: "regional", label: "地域通信", revenue: 200, operatingIncome: 0 },
        { key: "other", label: "その他", revenue: 100, operatingIncome: 3 },
      ],
      totals: { revenue: 1_000, segmentProfit: 0, elimination: 0, operatingIncome: 0 },
      source: nttKessanSource,
      note: "前年同期の識別値",
    },
    {
      periodId: "fy2026-q2",
      periodLabel: "2026年度 第2四半期（中間期累計）",
      segments: [
        { key: "ict", label: "総合ICT", revenue: 400, operatingIncome: -4 },
        { key: "global", label: "グローバル・ソリューション", revenue: 300, operatingIncome: 6 },
        { key: "regional", label: "地域通信", revenue: 200, operatingIncome: -2 },
        { key: "other", label: "その他", revenue: 100, operatingIncome: 0 },
      ],
      totals: { revenue: 1_000, segmentProfit: 0, elimination: -1, operatingIncome: -1 },
      source: nttKessanSource,
      note: "今期の識別値",
    },
  ],
};

describe("segmentCompositionSchema", () => {
  it("前年同期と今期の公式比較値を順序と合計照合を保って受け付ける", () => {
    const parsed = segmentCompositionSchema.parse(officialComparison);

    expect(parsed.periods.map((period) => period.periodId)).toEqual([
      "fy2025-q2",
      "fy2026-q2",
    ]);
    expect(parsed.periods[0]?.segments.map((segment) => segment.revenue)).toEqual([
      2_892_807,
      2_247_733,
      1_210_530,
      421_643,
    ]);
    expect(parsed.periods[0]?.totals).toEqual({
      revenue: 6_772_713,
      segmentProfit: 966_150,
      elimination: -21_121,
      operatingIncome: 945_029,
    });
    expect(parsed.periods[1]?.totals).toEqual({
      revenue: 7_362_154,
      segmentProfit: 843_968,
      elimination: -13_895,
      operatingIncome: 830_073,
    });
  });

  it("型付き2期間tupleを描画用viewへ写しても前年同期・今期の位置を保つ", () => {
    const parsed = segmentCompositionSchema.parse(officialComparison);
    const view = buildSegmentComposition(parsed);

    expect(view.periods.map((period) => period.periodId)).toEqual([
      "fy2025-q2",
      "fy2026-q2",
    ]);
    expect(view.periods.map((period) => period.bands[1].segments.map((segment) => segment.value))).toEqual([
      [474_722, 268_977, 187_540, 34_911],
      [482_052, 144_167, 188_247, 29_502],
    ]);
  });

  it("各期の外部顧客営業収益合計が一致しなければ失敗する", () => {
    const broken = structuredClone(officialComparison);
    broken.periods[0].segments[3]!.revenue -= 1;
    expect(() => segmentCompositionSchema.parse(broken)).toThrow();
  });

  it("各期のセグメント利益小計または消去照合が一致しなければ失敗する", () => {
    const brokenSubtotal = structuredClone(officialComparison);
    brokenSubtotal.periods[1].segments[0]!.operatingIncome += 1;
    expect(() => segmentCompositionSchema.parse(brokenSubtotal)).toThrow();

    const brokenElimination = structuredClone(officialComparison);
    brokenElimination.periods[0].totals.elimination += 1;
    expect(() => segmentCompositionSchema.parse(brokenElimination)).toThrow();
  });

  it("利益の正・負・0と、セグメント利益小計0をそのまま受け付ける", () => {
    const parsed = segmentCompositionSchema.parse(signedComparison);
    expect(parsed.periods[0]?.segments.map((segment) => segment.operatingIncome)).toEqual([
      5,
      -8,
      0,
      3,
    ]);
    expect(parsed.periods[0]?.totals.segmentProfit).toBe(0);
    expect(parsed.periods[1]?.segments.map((segment) => segment.operatingIncome)).toEqual([
      -4,
      6,
      -2,
      0,
    ]);
    expect(parsed.periods[1]?.totals.operatingIncome).toBe(-1);
  });

  it("前年同期の欠損・期間順違い・区分順違いを拒否する", () => {
    const onlyCurrent = { ...officialComparison, periods: [officialComparison.periods[1]] };
    expect(() => segmentCompositionSchema.parse(onlyCurrent)).toThrow();

    const reversed = { ...officialComparison, periods: [...officialComparison.periods].reverse() };
    expect(() => segmentCompositionSchema.parse(reversed)).toThrow();

    const reordered = structuredClone(officialComparison);
    reordered.periods[0].segments.reverse();
    expect(() => segmentCompositionSchema.parse(reordered)).toThrow();
  });

  it("収益の負値、非整数、NaN、Infinity、欠けた出典を拒否する", () => {
    const negativeRevenue = structuredClone(officialComparison);
    negativeRevenue.periods[0].segments[0]!.revenue = -1;
    expect(() => segmentCompositionSchema.parse(negativeRevenue)).toThrow();

    for (const invalid of [2.5, Number.NaN, Number.POSITIVE_INFINITY]) {
      const broken = structuredClone(officialComparison);
      broken.periods[0].segments[0]!.operatingIncome = invalid;
      expect(() => segmentCompositionSchema.parse(broken)).toThrow();
    }

    const missingSource = structuredClone(officialComparison);
    delete (missingSource.periods[0] as { source?: unknown }).source;
    expect(() => segmentCompositionSchema.parse(missingSource)).toThrow();
  });
});
