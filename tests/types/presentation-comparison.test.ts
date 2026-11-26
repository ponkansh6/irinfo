import { describe, expect, it } from "vitest";
import type {
  ComparisonViewpoint,
  PresentationComparison,
  SourceRef,
} from "@/lib/data/presentation-comparison";

const source: SourceRef = {
  label: "資料",
  url: "https://group.ntt/jp/ir/library/presentation/2026/260806.pdf",
  retrievedAt: "2026-11-26",
};

const viewpoint: ComparisonViewpoint = {
  id: "stanceOnResults",
  label: "決算に対する会社スタンス",
  previous: {
    term: "previous",
    termLabel: "前期",
    periodLabel: "2026年度第1四半期",
    statement: "記述",
    lead: [{ text: "記述" }],
    blocks: [{ paragraphs: [[{ text: "本文" }]] }],
    source,
  },
  current: {
    term: "current",
    termLabel: "当期",
    periodLabel: "2026年度第2四半期",
    statement: "記述",
    lead: [{ text: "記述" }],
    blocks: [{ paragraphs: [[{ text: "本文" }]] }],
    source,
  },
};

const comparison: PresentationComparison = [viewpoint, viewpoint, viewpoint];

// @ts-expect-error 取得日は 2026-11-26 以外を受け付けない
const invalidDate: SourceRef = { ...source, retrievedAt: "2026-11-25" };

// @ts-expect-error 未知の観点 ID は受け付けない
const invalidViewpoint: ComparisonViewpoint = { ...viewpoint, id: "unknown" };

// @ts-expect-error 観点が2つでは PresentationComparison にならない
const missingViewpoint: PresentationComparison = [viewpoint, viewpoint];

// @ts-expect-error 観点が4つでは PresentationComparison にならない
const extraViewpoint: PresentationComparison = [viewpoint, viewpoint, viewpoint, viewpoint];

describe("presentationComparison 型定義", () => {
  it("型チェックで不正な値を拒否する", () => {
    expect(comparison).toHaveLength(3);
    expect(invalidDate).toBeDefined();
    expect(invalidViewpoint).toBeDefined();
    expect(missingViewpoint).toBeDefined();
    expect(extraViewpoint).toBeDefined();
  });
});
