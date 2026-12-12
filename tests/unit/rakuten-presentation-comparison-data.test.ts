import { describe, expect, it } from "vitest";
import {
  RAKUTEN_PRESENTATION_COMPARISON_SOURCE_URLS as URLS,
  rakutenPresentationComparisonSchema,
  structuredStatement,
} from "@/lib/data/presentation-comparison";
import { rakutenPresentationComparison } from "@/lib/data/companies/rakuten-presentation-comparison";

describe("rakutenPresentationComparison", () => {
  const resultsUrl = "https://corp.rakuten.co.jp/investors/assets/doc/documents/26Q3tanshin_J.pdf";

  it("楽天の当期スタンスと注目トピックだけを順番に持つ", () => {
    expect(rakutenPresentationComparison.map(({ id, label }) => [id, label])).toEqual([
      ["stanceOnResults", "決算に対する会社スタンス"],
      ["topics", "注目トピック"],
    ]);
    for (const { current } of rakutenPresentationComparison) {
      expect(current.term).toBe("current");
      expect(current.termLabel).toBe("当期");
      expect(current.source.retrievedAt).toBe("2026-11-29");
      expect(current.source.url).toContain("corp.rakuten.co.jp");
      expect(current.source.url).not.toContain("group.ntt");
      expect(structuredStatement(current)).toBe(current.statement);
      expect(current.lead.length).toBeGreaterThan(0);
      expect(current.blocks.length).toBeGreaterThan(1);
      expect(current.blocks.every(({ label }) => Boolean(label))).toBe(true);
    }
  });

  it("当期資料と対応するトランスクリプトを出典にする", () => {
    const [stance, topics] = rakutenPresentationComparison;
    expect(stance.current.source.url).toBe(URLS.current);
    expect(topics.current.source.url).toBe(URLS.currentTranscript);
    expect(stance.current.additionalSources?.map(({ url }) => url)).toEqual([
      URLS.currentTranscript,
      resultsUrl,
    ]);
    expect(stance.current.additionalSources?.map(({ retrievedAt }) => retrievedAt)).toEqual([
      "2026-11-29",
      "2026-12-12",
    ]);
  });

  it("取得日や構造化本文が不正なデータを拒否する", () => {
    const invalidDate = structuredClone(rakutenPresentationComparison);
    invalidDate[0].current.source.retrievedAt = "2026-11-28" as "2026-11-29";
    expect(rakutenPresentationComparisonSchema.safeParse(invalidDate).success).toBe(false);

    const invalidStatement = structuredClone(rakutenPresentationComparison);
    invalidStatement[0].current.statement += "追記";
    expect(rakutenPresentationComparisonSchema.safeParse(invalidStatement).success).toBe(false);
  });
});
