import { describe, expect, it } from "vitest";
import {
  PRESENTATION_COMPARISON_SOURCE_URLS as URLS,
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
      expect(current.lead.length).toBeGreaterThan(0);
      expect(current.blocks.length).toBeGreaterThan(1);
      expect(current.blocks.every(({ label }) => Boolean(label))).toBe(true);
    }
  });

  it("追加資料の公式質疑と書き起こしのURL・取得日を保持する", () => {
    const expectedSources = [
      { url: URLS.currentQa, retrievedAt: "2026-12-12" },
      { url: URLS.currentTranscript, retrievedAt: "2026-12-12" },
    ];

    for (const { current } of presentationComparison) {
      const additionalSources = current.additionalSources ?? [];
      for (const expectedSource of expectedSources) {
        expect(additionalSources).toContainEqual(expect.objectContaining(expectedSource));
      }
    }
  });

  it("取得日や構造化本文が不正なデータを拒否する", () => {
    const invalidDate = structuredClone(presentationComparison);
    invalidDate[0].current.source.retrievedAt = "2026-11-25" as "2026-11-26";
    expect(presentationComparisonSchema.safeParse(invalidDate).success).toBe(false);

    const invalidAdditionalDate = structuredClone(presentationComparison);
    invalidAdditionalDate[0].current.additionalSources![1]!.retrievedAt = "2026-12-11" as "2026-11-26";
    expect(presentationComparisonSchema.safeParse(invalidAdditionalDate).success).toBe(false);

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
