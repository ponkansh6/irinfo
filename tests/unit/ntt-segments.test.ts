import { describe, expect, it } from "vitest";
import {
  nttSegmentComposition,
  nttSegmentCompositionView,
} from "@/lib/data/companies/ntt-segments";
import { segmentCompositionSchema } from "@/lib/data/segment-composition";
import { nttKessanSource } from "@/lib/data/companies/ntt";

describe("nttSegmentComposition", () => {
  it("1. スキーマ検証を通る", () => {
    expect(() => segmentCompositionSchema.parse(nttSegmentComposition)).not.toThrow();
  });

  it("2. 4セグメントの営業収益が短信の値と一致する", () => {
    expect(nttSegmentComposition.segments.map((segment) => segment.revenue)).toEqual([
      3_131_242, 2_514_919, 1_220_807, 495_186,
    ]);
  });

  it("3. 4セグメントのセグメント利益が短信の値と一致する", () => {
    expect(
      nttSegmentComposition.segments.map((segment) => segment.operatingIncome),
    ).toEqual([482_052, 144_167, 188_247, 29_502]);
  });

  it("4. 合計・消去・連結営業利益が短信の値と一致する", () => {
    expect(nttSegmentComposition.totals).toEqual({
      revenue: 7_362_154,
      segmentProfit: 843_968,
      elimination: -13_895,
      operatingIncome: 830_073,
    });
  });

  it("5. 期間・単位・出典が設定される", () => {
    expect(nttSegmentComposition.periodId).toBe("fy2026-q2");
    expect(nttSegmentComposition.unit).toBe("百万円");
    expect(nttSegmentComposition.source.url).toBe(nttKessanSource.url);
  });

  it("6. view の表示構成比が計画表と一致する", () => {
    expect(
      nttSegmentCompositionView.bands[0].shares.map((share) => share.percent),
    ).toEqual([42.5, 34.2, 16.6, 6.7]);
    expect(
      nttSegmentCompositionView.bands[1].shares.map((share) => share.percent),
    ).toEqual([57.1, 17.1, 22.3, 3.5]);
  });
});
