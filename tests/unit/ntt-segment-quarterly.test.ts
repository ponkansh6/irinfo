import { describe, expect, it } from "vitest";
import {
  buildNttSegmentQuarterlyMovingAveragePoints,
  nttSegmentQuarterlyMovingAverageSeries,
  nttSegmentQuarterlySeries,
  type NttSegmentPeriodId,
} from "@/lib/data/companies/ntt-segment-quarterly";

function valueFor(series: {
  points: readonly { periodId: string; value: number | null }[];
}, periodId: string) {
  return series.points.find((point) => point.periodId === periodId)?.value;
}

describe("NTT主要3セグメント四半期営業利益", () => {
  it("総合ICTのFY24Q1とFY24Q2単独値を表示期間に持つ", () => {
    const ict = nttSegmentQuarterlySeries.find(({ key }) => key === "ntt-segment-totalIct")!;

    expect(valueFor(ict, "fy2024-q1")).toBe(275_367);
    expect(valueFor(ict, "fy2024-q2")).toBe(277_959);
  });

  it("累計差分からFY25Q2グローバルとFY26Q2地域通信の単独値を算出する", () => {
    const global = nttSegmentQuarterlySeries.find(
      ({ key }) => key === "ntt-segment-globalSolutions",
    )!;
    const regional = nttSegmentQuarterlySeries.find(
      ({ key }) => key === "ntt-segment-regionalCommunications",
    )!;

    expect(valueFor(global, "fy2025-q2")).toBe(211_191);
    expect(valueFor(regional, "fy2026-q2")).toBe(89_725);
  });

  it("FY24Q1の初回4期MAはFY23Q2〜Q4の履歴を含める", () => {
    const expected = {
      "ntt-segment-totalIct": 281_768.25,
      "ntt-segment-globalSolutions": 77_467.5,
      "ntt-segment-regionalCommunications": 104_456,
    };

    for (const [key, value] of Object.entries(expected)) {
      const series = nttSegmentQuarterlyMovingAverageSeries.find((item) => item.key === key)!;
      expect(valueFor(series, "fy2024-q1")).toBe(value);
    }
  });

  it("表示対象は主要3セグメントである", () => {
    expect(nttSegmentQuarterlySeries.map(({ key }) => key)).toEqual([
      "ntt-segment-totalIct",
      "ntt-segment-globalSolutions",
      "ntt-segment-regionalCommunications",
    ]);
  });

  it("MA対象の連続4期に欠損があれば平均値も欠損にする", () => {
    const ict = nttSegmentQuarterlySeries[0]!;
    const points = buildNttSegmentQuarterlyMovingAveragePoints(
      ict.points,
      new Map<NttSegmentPeriodId, number | null>([
        ["fy2023-q2", null],
        ["fy2023-q3", 321_448],
        ["fy2023-q4", 242_182],
        ["fy2024-q1", 275_367],
      ]),
    );

    expect(points.find((point) => point.periodId === "fy2024-q1")?.value).toBeNull();
  });
});
