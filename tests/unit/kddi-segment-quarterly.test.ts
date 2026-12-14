import { describe, expect, it } from "vitest";
import {
  kddiSegmentQuarterlyMovingAverageSeries,
  kddiSegmentQuarterlySeries,
  kddiSegmentQuarterlyTargetKeys,
} from "@/lib/data/companies/kddi-segment-quarterly";
import { selectSegmentKeysAtLeastTenPercent } from "@/lib/data/segment-quarterly-selection";

function valueFor(
  series: { points: readonly { periodId: string; value: number | null }[] },
  periodId: string,
) {
  return series.points.find((point) => point.periodId === periodId)?.value;
}

describe("KDDI事業別利益（売上高10%以上）", () => {
  it("10%ちょうどは含み、その他も名前で除外しない", () => {
    const keys = selectSegmentKeysAtLeastTenPercent(
      [
        { key: "telecomCore", revenue: 709 },
        { key: "businessGrowth", revenue: 88 },
        { key: "other", revenue: 100 },
      ],
      1000,
    );
    expect(keys).toEqual(["telecomCore", "other"]);
  });

  it("最新構成期fy2026-q2の対象は資料順に2区分", () => {
    expect(kddiSegmentQuarterlyTargetKeys).toEqual(["telecomCore", "personalGrowth"]);
    expect(kddiSegmentQuarterlySeries.map(({ key }) => key)).toEqual([
      "kddi-segment-telecomCore",
      "kddi-segment-personalGrowth",
    ]);
  });

  it("新区分で比較可能な2026年3月期Q1〜2027年3月期Q2の6点を表示する", () => {
    const telecom = kddiSegmentQuarterlySeries[0]!;
    expect(telecom.points).toHaveLength(6);
    expect(telecom.points[0]?.periodId).toBe("fy2025-q1");
    expect(valueFor(telecom, "fy2025-q1")).toBe(176_317);
    expect(valueFor(telecom, "fy2026-q2")).toBe(224_967);
    expect(valueFor(kddiSegmentQuarterlySeries[1]!, "fy2026-q2")).toBe(59_444);
  });

  it("Q1+Q2単独値が中間累計セグメント利益に一致する", () => {
    const fy2025 = kddiSegmentQuarterlySeries.map(
      (series) =>
        (valueFor(series, "fy2025-q1") ?? 0) + (valueFor(series, "fy2025-q2") ?? 0),
    );
    const fy2026 = kddiSegmentQuarterlySeries.map(
      (series) =>
        (valueFor(series, "fy2026-q1") ?? 0) + (valueFor(series, "fy2026-q2") ?? 0),
    );
    expect(fy2025).toEqual([373_299, 110_840]);
    expect(fy2026).toEqual([435_673, 114_935]);
  });

  it("4期MAは連続4期が揃う2026年3月期Q4から表示する", () => {
    const telecom = kddiSegmentQuarterlyMovingAverageSeries[0]!;
    expect(valueFor(telecom, "fy2025-q1")).toBeNull();
    expect(valueFor(telecom, "fy2025-q3")).toBeNull();
    expect(valueFor(telecom, "fy2025-q4")).toBe(194_098);
    expect(valueFor(telecom, "fy2026-q2")).toBe(209_691.5);
    expect(valueFor(kddiSegmentQuarterlyMovingAverageSeries[1]!, "fy2026-q2")).toBe(56_117);
  });

  it("系列ラベルで調整後営業利益ベースであることと出典を示す", () => {
    for (const series of kddiSegmentQuarterlySeries) {
      expect(series.label).toContain("調整後営業利益");
      expect(series.unit).toBe("百万円");
      expect(series.sources?.length).toBeGreaterThan(0);
      expect(
        series.sources?.some((source) => source.url.includes("261106_data_sN7ynb")),
      ).toBe(true);
    }
  });
});
