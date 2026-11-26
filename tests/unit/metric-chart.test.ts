import { describe, expect, it } from "vitest";
import { getBarHeights } from "@/components/metric-chart/metric-chart";

describe("getBarHeights", () => {
  it("当期が前年より大きい場合は当期の棒が高い", () => {
    const { previousHeight, currentHeight } = getBarHeights(
      6_772_713,
      7_362_154,
    );
    expect(currentHeight).toBeGreaterThan(previousHeight);
    expect(previousHeight).toBeGreaterThan(0);
  });

  it("当期が前年より小さい場合は前年の棒が高い", () => {
    const { previousHeight, currentHeight } = getBarHeights(945_029, 830_073);
    expect(previousHeight).toBeGreaterThan(currentHeight);
  });

  it("同値なら同じ高さで、0 でも失敗しない", () => {
    const equal = getBarHeights(100, 100);
    expect(equal.previousHeight).toBe(equal.currentHeight);
    expect(equal.previousHeight).toBeGreaterThan(0);

    expect(getBarHeights(0, 0)).toEqual({
      previousHeight: 0,
      currentHeight: 0,
    });
  });
});
