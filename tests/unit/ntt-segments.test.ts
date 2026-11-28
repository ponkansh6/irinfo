import { describe, expect, it } from "vitest";
import {
  buildSignedSegmentStack,
  segmentCompositionSchema,
} from "@/lib/data/segment-composition";
import {
  nttSegmentComposition,
  nttSegmentCompositionView,
} from "@/lib/data/companies/ntt-segments";
import { nttKessanSource } from "@/lib/data/companies/ntt";

describe("nttSegmentComposition", () => {
  it("公式資料の前年同期・今期の比較データがスキーマを通る", () => {
    expect(() => segmentCompositionSchema.parse(nttSegmentComposition)).not.toThrow();
    expect(nttSegmentComposition.unit).toBe("百万円");
    expect(nttSegmentComposition.periods.map((period) => period.periodId)).toEqual([
      "fy2025-q2",
      "fy2026-q2",
    ]);
    expect(nttSegmentComposition.periods.map((period) => period.source.url)).toEqual([
      nttKessanSource.url,
      nttKessanSource.url,
    ]);
  });

  it("両期の4区分値と外部顧客営業収益合計が短信の値と一致する", () => {
    expect(
      nttSegmentComposition.periods.map((period) =>
        period.segments.map((segment) => [segment.key, segment.revenue]),
      ),
    ).toEqual([
      [
        ["ict", 2_892_807],
        ["global", 2_247_733],
        ["regional", 1_210_530],
        ["other", 421_643],
      ],
      [
        ["ict", 3_131_242],
        ["global", 2_514_919],
        ["regional", 1_220_807],
        ["other", 495_186],
      ],
    ]);
    expect(nttSegmentComposition.periods.map((period) => period.totals.revenue)).toEqual([
      6_772_713,
      7_362_154,
    ]);
  });

  it("両期の利益小計・消去調整・連結営業利益を別々に照合する", () => {
    expect(
      nttSegmentComposition.periods.map((period) =>
        period.segments.map((segment) => segment.operatingIncome),
      ),
    ).toEqual([
      [474_722, 268_977, 187_540, 34_911],
      [482_052, 144_167, 188_247, 29_502],
    ]);
    expect(nttSegmentComposition.periods.map((period) => period.totals)).toEqual([
      {
        revenue: 6_772_713,
        segmentProfit: 966_150,
        elimination: -21_121,
        operatingIncome: 945_029,
      },
      {
        revenue: 7_362_154,
        segmentProfit: 843_968,
        elimination: -13_895,
        operatingIncome: 830_073,
      },
    ]);
  });

  it("表示用利益スタックは正・負・0をゼロ起点で独立して積む", () => {
    const stack = buildSignedSegmentStack(
      [
        { key: "ict", label: "総合ICT", revenue: 0, operatingIncome: 5 },
        { key: "global", label: "グローバル・ソリューション", revenue: 0, operatingIncome: -8 },
        { key: "regional", label: "地域通信", revenue: 0, operatingIncome: 0 },
        { key: "other", label: "その他", revenue: 0, operatingIncome: 3 },
      ],
      "operatingIncome",
    );

    expect(stack.segments.map(({ value, start, end }) => [value, start, end])).toEqual([
      [5, 0, 5],
      [-8, 0, -8],
      [0, 5, 5],
      [3, 5, 8],
    ]);
    expect(stack).toMatchObject({ positiveTotal: 8, negativeTotal: -8, netTotal: 0 });
  });

  it("viewの2期間それぞれに金額ベースの収益・利益stackを持つ", () => {
    expect(nttSegmentCompositionView.periods).toHaveLength(2);
    expect(nttSegmentCompositionView.periods.map((period) =>
      period.bands.map((band) => band.key),
    )).toEqual([
      ["revenue", "operatingIncome"],
      ["revenue", "operatingIncome"],
    ]);
    expect(nttSegmentCompositionView.periods.map((period) =>
      period.bands[1].segments.map((segment) => segment.value),
    )).toEqual([
      [474_722, 268_977, 187_540, 34_911],
      [482_052, 144_167, 188_247, 29_502],
    ]);
    expect(nttSegmentCompositionView.periods.map((period) =>
      period.bands[1].negativeTotal,
    )).toEqual([0, 0]);
  });
});
