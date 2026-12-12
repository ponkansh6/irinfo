import { describe, expect, it } from "vitest";
import {
  presentationComparison,
  presentationComparisonSchema,
  structuredStatement,
} from "@/lib/data/presentation-comparison";

describe("presentationComparison データ", () => {
  it("当期の決算スタンスと注目トピックだけを順番に持つ", () => {
    expect(presentationComparison.map(({ id, label }) => [id, label])).toEqual([
      ["stanceOnResults", "決算に対する会社スタンス"],
      ["topics", "注目トピック"],
    ]);
    for (const viewpoint of presentationComparison) {
      expect(viewpoint.current.term).toBe("current");
      expect(viewpoint.current.termLabel).toBe("当期");
      expect(viewpoint.current.statement).not.toHaveLength(0);
    }
  });

  it("各当期記述にNTT資料の出典があり、本文と構造化ブロックが一致する", () => {
    for (const { current } of presentationComparison) {
      expect(current.source.url).toMatch(/^https:\/\/group\.ntt\//);
      expect(current.source.retrievedAt).toBe("2026-11-26");
      expect(structuredStatement(current)).toBe(current.statement);
    }
  });

  it("取得日や構造化本文が不正なデータを拒否する", () => {
    const invalidDate = structuredClone(presentationComparison);
    invalidDate[0].current.source.retrievedAt = "2026-11-25" as "2026-11-26";
    expect(presentationComparisonSchema.safeParse(invalidDate).success).toBe(false);

    const invalidStatement = structuredClone(presentationComparison);
    invalidStatement[0].current.statement += "追記";
    expect(presentationComparisonSchema.safeParse(invalidStatement).success).toBe(false);
  });

  it("予想スタンスや前期を含む観点構造を拒否する", () => {
    const invalid = structuredClone(presentationComparison) as unknown as Array<Record<string, unknown>>;
    invalid[0]!.previous = invalid[0]!.current;
    expect(presentationComparisonSchema.safeParse(invalid).success).toBe(false);

    const unknownViewpoint = structuredClone(presentationComparison) as unknown as Array<Record<string, unknown>>;
    unknownViewpoint[1]!.id = "futureOutlook";
    expect(presentationComparisonSchema.safeParse(unknownViewpoint).success).toBe(false);
  });
});
