import { describe, expect, it } from "vitest";
import {
  RAKUTEN_PRESENTATION_COMPARISON_SOURCE_URLS as URLS,
  rakutenPresentationComparisonSchema,
  structuredStatement,
} from "@/lib/data/presentation-comparison";
import { rakutenPresentationComparison } from "@/lib/data/companies/rakuten-presentation-comparison";

describe("rakutenPresentationComparison", () => {
  it("楽天用スキーマを通る（取得日リテラルは2026-11-29）", () => {
    expect(() =>
      rakutenPresentationComparisonSchema.parse(rakutenPresentationComparison),
    ).not.toThrow();
    for (const viewpoint of rakutenPresentationComparison) {
      for (const entry of [viewpoint.previous, viewpoint.current]) {
        expect(entry.source.retrievedAt).toBe("2026-11-29");
        for (const extra of entry.additionalSources ?? []) {
          expect(extra.retrievedAt).toBe("2026-11-29");
        }
      }
    }
  });

  it("3観点のidとラベルがNTTと同じ固定順", () => {
    expect(rakutenPresentationComparison.map((v) => [v.id, v.label])).toEqual([
      ["stanceOnResults", "決算に対する会社スタンス"],
      ["futureOutlook", "今後の予想スタンス"],
      ["topics", "注目トピック"],
    ]);
  });

  it("出典は前期=26Q2・当期=26Q3で、NTTのURLを含まない", () => {
    const [stance, outlook, topics] = rakutenPresentationComparison;
    expect(stance!.previous.source.url).toBe(URLS.previous);
    expect(stance!.current.source.url).toBe(URLS.current);
    expect(outlook!.previous.source.url).toBe(URLS.previous);
    expect(outlook!.current.source.url).toBe(URLS.current);
    expect(topics!.previous.source.url).toBe(URLS.previousTranscript);
    expect(topics!.current.source.url).toBe(URLS.currentTranscript);
    expect(URLS.previous).toContain("26Q2PPT_J.pdf");
    expect(URLS.current).toContain("26Q3PPT_J.pdf");
    for (const viewpoint of rakutenPresentationComparison) {
      for (const entry of [viewpoint.previous, viewpoint.current]) {
        expect(entry.source.url).toContain("corp.rakuten.co.jp");
        expect(entry.source.url).not.toContain("group.ntt");
        expect(entry.periodLabel).not.toContain("2026年度");
      }
    }
    expect(stance!.previous.periodLabel).toBe("2026年12月期 第2四半期");
    expect(stance!.current.periodLabel).toBe("2026年12月期 第3四半期");
  });

  it("追加出典は決算・予想スタンスの前期/当期にトランスクリプト1件ずつ", () => {
    const [stance, outlook, topics] = rakutenPresentationComparison;
    expect(stance!.previous.additionalSources?.map((s) => s.url)).toEqual([URLS.previousTranscript]);
    expect(stance!.current.additionalSources?.map((s) => s.url)).toEqual([URLS.currentTranscript]);
    expect(outlook!.previous.additionalSources?.map((s) => s.url)).toEqual([URLS.previousTranscript]);
    expect(outlook!.current.additionalSources?.map((s) => s.url)).toEqual([URLS.currentTranscript]);
    expect(topics!.previous.additionalSources).toBeUndefined();
    expect(topics!.current.additionalSources).toBeUndefined();
  });

  it("注記は予想スタンス前期側にのみ、ガイダンスの根拠を示す", () => {
    const noted = rakutenPresentationComparison.flatMap((v) =>
      [v.previous, v.current].filter((entry) => entry.note !== undefined),
    );
    expect(noted).toHaveLength(1);
    expect(rakutenPresentationComparison[1]!.previous.note).toBe(
      "楽天グループは連結業績予想の定量ガイダンスを開示していないため、2026年12月期第2四半期決算説明会で示された税引前利益・四半期利益の通期黒字化ガイダンスを用いた。",
    );
  });

  it("6記述すべてで構造化本文が確定稿と一致する", () => {
    for (const viewpoint of rakutenPresentationComparison) {
      for (const entry of [viewpoint.previous, viewpoint.current]) {
        expect(structuredStatement(entry)).toBe(entry.statement);
      }
    }
  });

  it("ブロック構成がNTTと同じ型（決算4ブロック/予想3ブロック/トピックはラベルなし）", () => {
    const [stance, outlook, topics] = rakutenPresentationComparison;
    expect(stance!.previous.blocks.map((b) => b.label)).toEqual([
      "全体の推移",
      "増収要因",
      "営業増益要因",
      "帰属利益増益要因",
    ]);
    expect(stance!.current.blocks.map((b) => b.label)).toEqual([
      "全体の推移",
      "増収要因",
      "営業増益要因",
      "帰属利益減益要因",
    ]);
    expect(outlook!.previous.blocks.map((b) => b.label)).toEqual([
      "予想サマリー",
      "増収予想要因",
      "増益・減益予想要因",
    ]);
    expect(outlook!.current.blocks.map((b) => b.label)).toEqual([
      "予想サマリー",
      "増収予想要因",
      "利益・財務方針",
    ]);
    for (const entry of [topics!.previous, topics!.current]) {
      expect(entry.blocks).toHaveLength(3);
      expect(entry.blocks.every((b) => b.label === undefined)).toBe(true);
    }
  });

  it("本文は各期の決算説明資料・説明会の事実に基づく", () => {
    const [stance, outlook, topics] = rakutenPresentationComparison;
    expect(stance!.previous.statement).toContain("Q2として過去最高");
    expect(stance!.current.statement).toContain("MNO開始後の過去最高");
    expect(stance!.current.statement).toContain("ふるさと納税");
    expect(outlook!.previous.statement).toContain("通期黒字化を目指す新ガイダンス");
    expect(outlook!.current.statement).toContain("開示しない方針を維持");
    expect(topics!.previous.statement).toContain("ローミング");
    expect(topics!.current.statement).toContain("フィンテック再編が10月1日に完了");
  });
});
