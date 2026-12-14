import { describe, expect, it } from "vitest";
import {
  buildSoftbankSegmentQuarterlyMovingAveragePoints,
  softbankSegmentQuarterlyMovingAverageSeries,
  softbankSegmentQuarterlySeries,
  softbankSegmentQuarterlyTargetKeys,
  type SoftbankSegmentPeriodId,
} from "@/lib/data/companies/softbank-segment-quarterly";
import { selectSegmentKeysAtLeastTenPercent } from "@/lib/data/segment-quarterly-selection";

function valueFor(
  series: { points: readonly { periodId: string; value: number | null }[] },
  periodId: string,
) {
  return series.points.find((point) => point.periodId === periodId)?.value;
}

describe("ソフトバンク事業別利益（売上高10%以上）", () => {
  it("10%ちょうどは含み、10%未満は含めず、その他も同じ式で判定する", () => {
    const keys = selectSegmentKeysAtLeastTenPercent(
      [
        { key: "a", revenue: 100 },
        { key: "b", revenue: 99 },
        { key: "other", revenue: 100 },
      ],
      1000,
    );
    expect(keys).toEqual(["a", "other"]);
  });

  it("最新構成期fy2026-q2の対象は資料順に4区分", () => {
    expect(softbankSegmentQuarterlyTargetKeys).toEqual([
      "consumer",
      "enterprise",
      "distribution",
      "mediaEc",
    ]);
    expect(softbankSegmentQuarterlySeries.map(({ key }) => key)).toEqual([
      "softbank-segment-consumer",
      "softbank-segment-enterprise",
      "softbank-segment-distribution",
      "softbank-segment-mediaEc",
    ]);
  });

  it("表示は2025年3月期Q1〜2027年3月期Q2の10点で、累計差分の単独値を持つ", () => {
    const consumer = softbankSegmentQuarterlySeries[0]!;
    expect(consumer.points).toHaveLength(10);
    expect(consumer.points[0]?.periodId).toBe("fy2024-q1");
    expect(valueFor(consumer, "fy2024-q1")).toBe(156_365);
    expect(valueFor(consumer, "fy2026-q2")).toBe(170_008);
    const latest = softbankSegmentQuarterlySeries.map((series) =>
      valueFor(series, "fy2026-q2"),
    );
    expect(latest).toEqual([170_008, 62_556, 12_521, 59_780]);
  });

  it("fy2026のQ1+Q2単独値が中間累計セグメント利益に一致する", () => {
    const cumulative = softbankSegmentQuarterlySeries.map(
      (series) =>
        (valueFor(series, "fy2026-q1") ?? 0) + (valueFor(series, "fy2026-q2") ?? 0),
    );
    expect(cumulative).toEqual([322_927, 124_785, 25_440, 126_479]);
  });

  it("4期MAはfy2023履歴を使い、初回と最新が算出できる", () => {
    const consumer = softbankSegmentQuarterlyMovingAverageSeries[0]!;
    expect(valueFor(consumer, "fy2024-q1")).toBe(125_886);
    expect(valueFor(consumer, "fy2026-q2")).toBe(135_720.75);
  });

  it("MA対象の連続4期に欠損があれば平均値も欠損にする", () => {
    const consumer = softbankSegmentQuarterlySeries[0]!;
    const points = buildSoftbankSegmentQuarterlyMovingAveragePoints(
      consumer.points,
      new Map<SoftbankSegmentPeriodId, number | null>([
        ["fy2023-q2", 10],
        ["fy2023-q3", 20],
        ["fy2023-q4", null],
        ["fy2024-q1", 40],
      ]),
    );
    expect(points[0]?.value).toBeNull();
  });

  it("系列ラベルと注記で営業利益であることと出典を示す", () => {
    for (const series of softbankSegmentQuarterlySeries) {
      expect(series.label).toContain("営業利益");
      expect(series.unit).toBe("百万円");
      expect(series.sources?.length).toBeGreaterThan(0);
      for (const source of series.sources ?? []) {
        expect(source.url).toContain("softbank.jp");
      }
    }
  });
});
