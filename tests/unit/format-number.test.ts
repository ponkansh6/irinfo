import { describe, expect, it } from "vitest";
import {
  formatAmount,
  formatPercent,
  formatYoyPercent,
} from "@/lib/format/number";

describe("formatAmount", () => {
  it("百万円単位を桁区切りで整形する", () => {
    expect(formatAmount(1234567, "百万円")).toBe("1,234,567百万円");
  });

  it("億円単位を桁区切りで整形する", () => {
    expect(formatAmount(1234, "億円")).toBe("1,234億円");
  });

  it("円単位を桁区切りで整形する", () => {
    expect(formatAmount(1234567, "円")).toBe("1,234,567円");
  });

  it("円単位の小数を落とさずに表示する", () => {
    expect(formatAmount(6.15, "円")).toBe("6.15円");
    expect(formatAmount(12.2, "円")).toBe("12.20円");
  });

  it("指定した小数桁で丸める", () => {
    expect(formatAmount(1234.56, "億円", { fractionDigits: 1 })).toBe(
      "1,234.6億円",
    );
  });

  it("正の値に符号を付ける", () => {
    expect(formatAmount(100, "億円", { signDisplay: "always" })).toBe(
      "+100億円",
    );
  });

  it("負の値に負号を付ける", () => {
    expect(formatAmount(-100, "億円")).toBe("-100億円");
  });

  it("0 と未確定(null)を区別する", () => {
    expect(formatAmount(0, "億円")).toBe("0億円");
    expect(formatAmount(null, "億円")).toBe("—");
  });

  it("未確定時の表示を差し替えられる", () => {
    expect(
      formatAmount(null, "億円", { fallback: "未確定" }),
    ).toBe("未確定");
  });

  it("小数桁数が負なら RangeError を投げる", () => {
    expect(() => formatAmount(1, "億円", { fractionDigits: -1 })).toThrow(
      RangeError,
    );
  });
});

describe("formatPercent", () => {
  it("既定では小数1桁で%を付ける", () => {
    expect(formatPercent(12.34)).toBe("12.3%");
  });

  it("負の%を整形する", () => {
    expect(formatPercent(-3.16)).toBe("-3.2%");
  });

  it("0 は符号なしで整形する", () => {
    expect(formatPercent(0)).toBe("0.0%");
  });

  it("指定した小数桁で丸める", () => {
    expect(formatPercent(12.345, { fractionDigits: 2 })).toBe("12.35%");
  });

  it("正の値に符号を付ける", () => {
    expect(formatPercent(12.34, { signDisplay: "always" })).toBe("+12.3%");
  });

  it("null は未確定表示にする", () => {
    expect(formatPercent(null)).toBe("—");
  });
});

describe("formatYoyPercent", () => {
  it("正の前年比に + を付ける", () => {
    expect(formatYoyPercent(5.24)).toBe("+5.2%");
  });

  it("負の前年比に - を付ける", () => {
    expect(formatYoyPercent(-3.16)).toBe("-3.2%");
  });

  it("0 の前年比には符号を付けない", () => {
    expect(formatYoyPercent(0)).toBe("0.0%");
  });

  it("null の前年比は未確定表示にする", () => {
    expect(formatYoyPercent(null)).toBe("—");
  });

  it("前年比の小数桁を指定できる", () => {
    expect(formatYoyPercent(5.246, { fractionDigits: 2 })).toBe("+5.25%");
  });
});
