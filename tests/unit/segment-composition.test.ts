import { describe, expect, it } from "vitest";
import {
  buildSegmentComposition,
  calculateSegmentShares,
  segmentCompositionSchema,
  type SegmentComposition,
} from "@/lib/data/segment-composition";
import { nttKessanSource } from "@/lib/data/companies/ntt";
import { formatPercent } from "@/lib/format/number";

const validComposition: SegmentComposition = {
  periodId: "fy2026-q2",
  periodLabel: "2026年度 第2四半期（中間期累計）",
  unit: "百万円",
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
  note: "2026年度第2四半期決算短信（6）セグメント情報に基づく",
};

describe("segmentCompositionSchema", () => {
  it("1. 正しいNTTデータを受け付け、4セグメントを固定順で返す", () => {
    const parsed = segmentCompositionSchema.parse(validComposition);
    expect(parsed.segments.map((segment) => segment.key)).toEqual([
      "ict",
      "global",
      "regional",
      "other",
    ]);
  });

  it("2. revenue合計が totals.revenue と一致しない場合は失敗する", () => {
    const broken = {
      ...validComposition,
      segments: validComposition.segments.map((segment) =>
        segment.key === "other" ? { ...segment, revenue: 495_185 } : segment,
      ),
    };
    expect(() => segmentCompositionSchema.parse(broken)).toThrow();
  });

  it("3. operatingIncome合計が totals.segmentProfit と一致しない場合は失敗する", () => {
    const broken = {
      ...validComposition,
      segments: validComposition.segments.map((segment) =>
        segment.key === "ict" ? { ...segment, operatingIncome: 482_053 } : segment,
      ),
    };
    expect(() => segmentCompositionSchema.parse(broken)).toThrow();
  });

  it("4. segmentProfit + elimination が operatingIncome と一致しない場合は失敗する", () => {
    const broken = {
      ...validComposition,
      totals: { ...validComposition.totals, elimination: -13_894 },
    };
    expect(() => segmentCompositionSchema.parse(broken)).toThrow();
  });

  it("5a. keyの重複を拒否する", () => {
    const broken = {
      ...validComposition,
      segments: validComposition.segments.map((segment) =>
        segment.key === "other" ? { ...segment, key: "ict" } : segment,
      ),
    };
    expect(() => segmentCompositionSchema.parse(broken)).toThrow();
  });

  it("5b. keyの順序違いを拒否する", () => {
    const broken = {
      ...validComposition,
      segments: [
        validComposition.segments[1]!,
        validComposition.segments[0]!,
        validComposition.segments[2]!,
        validComposition.segments[3]!,
      ],
    };
    expect(() => segmentCompositionSchema.parse(broken)).toThrow();
  });

  it("6. 非整数値・NaN・Infinityを拒否する", () => {
    const withFraction = {
      ...validComposition,
      segments: validComposition.segments.map((segment) =>
        segment.key === "ict" ? { ...segment, revenue: 3_131_242.5 } : segment,
      ),
    };
    expect(() => segmentCompositionSchema.parse(withFraction)).toThrow();

    const withNaN = {
      ...validComposition,
      segments: validComposition.segments.map((segment) =>
        segment.key === "ict" ? { ...segment, revenue: Number.NaN } : segment,
      ),
    };
    expect(() => segmentCompositionSchema.parse(withNaN)).toThrow();

    const withInfinity = {
      ...validComposition,
      segments: validComposition.segments.map((segment) =>
        segment.key === "ict" ? { ...segment, revenue: Number.POSITIVE_INFINITY } : segment,
      ),
    };
    expect(() => segmentCompositionSchema.parse(withInfinity)).toThrow();
  });
});

describe("calculateSegmentShares", () => {
  it("7. 営業収益の tenths が [425, 342, 166, 67] で合計1000になる", () => {
    const shares = calculateSegmentShares(
      validComposition.segments.map((segment) => ({
        key: segment.key,
        label: segment.label,
        value: segment.revenue,
      })),
      validComposition.totals.revenue,
    );
    expect(shares.map((share) => share.tenths)).toEqual([425, 342, 166, 67]);
    expect(shares.map((share) => share.percent)).toEqual([42.5, 34.2, 16.6, 6.7]);
    expect(shares.reduce((sum, share) => sum + share.tenths, 0)).toBe(1000);
  });

  it("8. 営業利益の tenths が [571, 171, 223, 35] で合計1000になる", () => {
    const shares = calculateSegmentShares(
      validComposition.segments.map((segment) => ({
        key: segment.key,
        label: segment.label,
        value: segment.operatingIncome,
      })),
      validComposition.totals.segmentProfit,
    );
    expect(shares.map((share) => share.tenths)).toEqual([571, 171, 223, 35]);
    expect(shares.map((share) => share.percent)).toEqual([57.1, 17.1, 22.3, 3.5]);
    expect(shares.reduce((sum, share) => sum + share.tenths, 0)).toBe(1000);
  });

  it("10. 最大剰余法: [1, 1, 1] / 合計3 では余りが固定順の先に配分される", () => {
    const shares = calculateSegmentShares(
      [
        { key: "ict", label: "総合ICT", value: 1 },
        { key: "global", label: "グローバル・ソリューション", value: 1 },
        { key: "regional", label: "地域通信", value: 1 },
      ],
      3,
    );
    expect(shares.map((share) => share.tenths)).toEqual([334, 333, 333]);
    expect(shares.map((share) => share.percent)).toEqual([33.4, 33.3, 33.3]);
  });

  it("11. 入力の順序を入れ替えても、固定順で同じ配分になる", () => {
    const shares = calculateSegmentShares(
      [
        { key: "regional", label: "地域通信", value: 1 },
        { key: "ict", label: "総合ICT", value: 1 },
        { key: "global", label: "グローバル・ソリューション", value: 1 },
      ],
      3,
    );
    expect(shares.map((share) => share.key)).toEqual(["ict", "global", "regional"]);
    expect(shares.map((share) => share.tenths)).toEqual([334, 333, 333]);
  });

  it("12. 合計が0以下、または負値を含む場合は例外を投げる", () => {
    expect(() =>
      calculateSegmentShares([{ key: "ict", label: "総合ICT", value: 0 }], 0),
    ).toThrow();
    expect(() =>
      calculateSegmentShares([{ key: "ict", label: "総合ICT", value: -1 }], 100),
    ).toThrow();
  });
});

describe("buildSegmentComposition", () => {
  it("9. 営業利益の分母は連結営業利益ではなくセグメント利益合計である", () => {
    const view = buildSegmentComposition(
      segmentCompositionSchema.parse(validComposition),
    );
    expect(view.bands[1].total).toBe(843_968);
    expect(view.bands[1].total).not.toBe(830_073);
    expect(view.bands[1].shares[0]?.rawPercent).toBeCloseTo(57.117331, 5);
  });

  it("13. 帯ラベルと出典が設定される", () => {
    const view = buildSegmentComposition(
      segmentCompositionSchema.parse(validComposition),
    );
    expect(view.bands[0].label).toBe("営業収益");
    expect(view.bands[1].label).toBe("営業利益");
    expect(view.bands[0].total).toBe(7_362_154);
    expect(view.source.url).toBe(nttKessanSource.url);
    expect(view.periodLabel).toBe("2026年度 第2四半期（中間期累計）");
  });

  it("14. formatPercent が表示形式を返す", () => {
    const view = buildSegmentComposition(
      segmentCompositionSchema.parse(validComposition),
    );
    expect(formatPercent(view.bands[0].shares[0]!.percent)).toBe("42.5%");
    expect(formatPercent(100)).toBe("100.0%");
    expect(formatPercent(0)).toBe("0.0%");
  });
});
