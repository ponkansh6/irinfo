import { describe, expect, it } from "vitest";
import {
  rakutenSegmentQuarterlyMovingAverageSeries,
  rakutenSegmentQuarterlySeries,
} from "@/lib/data/companies/rakuten-segment-quarterly";

function valueFor(series: {
  points: readonly { periodId: string; value: number | null }[];
}, periodId: string) {
  return series.points.find((point) => point.periodId === periodId)?.value;
}

describe("楽天主要3セグメント四半期Non-GAAP営業利益", () => {
  it("公式データシートの単独四半期値を持つ", () => {
    const internet = rakutenSegmentQuarterlySeries.find(
      ({ key }) => key === "rakuten-segment-internetService",
    )!;
    const fintech = rakutenSegmentQuarterlySeries.find(
      ({ key }) => key === "rakuten-segment-fintech",
    )!;
    const mobile = rakutenSegmentQuarterlySeries.find(
      ({ key }) => key === "rakuten-segment-mobile",
    )!;

    expect(valueFor(internet, "fy2024-q1")).toBe(10_478);
    expect(valueFor(internet, "fy2025-q3")).toBe(23_814);
    expect(valueFor(internet, "fy2026-q3")).toBe(16_371);
    expect(valueFor(fintech, "fy2026-q3")).toBe(68_011);
    expect(valueFor(mobile, "fy2026-q3")).toBe(-28_658);
  });

  it("FY24Q1の初回4期MAはFY23Q2〜Q4の履歴を含み、負値も維持する", () => {
    const expected = {
      "rakuten-segment-internetService": 16_456.75,
      "rakuten-segment-fintech": 30_853.25,
      "rakuten-segment-mobile": -70_474.25,
    };

    for (const [key, value] of Object.entries(expected)) {
      const series = rakutenSegmentQuarterlyMovingAverageSeries.find(
        (item) => item.key === key,
      )!;
      expect(valueFor(series, "fy2024-q1")).toBe(value);
    }
  });
});
