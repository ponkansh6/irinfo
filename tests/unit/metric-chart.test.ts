import { describe, expect, it } from "vitest";
import {
  formatTick,
  getAxisScale,
  getBarHeights,
} from "@/components/metric-chart/metric-chart";

describe("getAxisScale", () => {
  it("最大値から0を含む4〜6本のnice step目盛りを導出する", () => {
    expect(getAxisScale(7_362_154)).toEqual({
      step: 2_000_000,
      upperBound: 8_000_000,
      ticks: [0, 2_000_000, 4_000_000, 6_000_000, 8_000_000],
    });
    expect(getAxisScale(945_029)).toEqual({
      step: 250_000,
      upperBound: 1_000_000,
      ticks: [0, 250_000, 500_000, 750_000, 1_000_000],
    });
    expect(getAxisScale(595_651)).toEqual({
      step: 200_000,
      upperBound: 600_000,
      ticks: [0, 200_000, 400_000, 600_000],
    });
  });

  it("どの最大値でも目盛りは4〜6本で上限は最大値以上になる", () => {
    for (const max of [1, 6.15, 830_073, 7_362_154, 48_733_315]) {
      const { ticks } = getAxisScale(max);
      expect(ticks[0]).toBe(0);
      expect(ticks.length).toBeGreaterThanOrEqual(4);
      expect(ticks.length).toBeLessThanOrEqual(6);
      expect(ticks.at(-1)!).toBeGreaterThanOrEqual(max);
      expect(ticks.at(-1)! % ticks[1]).toBeCloseTo(0, 6);
    }
  });

  it("不正な最大値は受け付けない", () => {
    expect(() => getAxisScale(Number.NaN)).toThrow();
    expect(() => getAxisScale(-1)).toThrow();
  });
});

describe("getBarHeights", () => {
  it("3本とも同じ上限で値に比例した高さを返す", () => {
    const heights = getBarHeights([6_590_625, 6_772_713, 7_362_154], 8_000_000);
    expect(heights).toHaveLength(3);
    expect(heights[0]).toBeGreaterThan(0);
    expect(heights[0]).toBeLessThan(heights[1]);
    expect(heights[1]).toBeLessThan(heights[2]);
    expect(heights[0] / heights[2]).toBeCloseTo(6_590_625 / 7_362_154, 6);
  });

  it("全値が0でも失敗しない", () => {
    expect(getBarHeights([0, 0, 0], 1)).toEqual([0, 0, 0]);
  });
});

describe("formatTick", () => {
  it("桁区切りで目盛り数値を表示する", () => {
    expect(formatTick(0)).toBe("0");
    expect(formatTick(2_000_000)).toBe("2,000,000");
  });
});
