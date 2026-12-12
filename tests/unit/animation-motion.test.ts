import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const readCss = (rel: string) =>
  readFileSync(join(process.cwd(), rel), "utf8");

/** 最初にマッチしたセレクタの宣言ブロックを取り出す */
function ruleBlock(css: string, selectorPattern: RegExp): string | null {
  const match = css.match(selectorPattern);
  if (!match || match.index === undefined) return null;
  const open = css.indexOf("{", match.index);
  const close = css.indexOf("}", open);
  if (open === -1 || close === -1) return null;
  return css.slice(open + 1, close);
}

describe("チャート表示タブのモーション", () => {
  const css = readCss("components/metric-chart/chart-view-tabs.module.css");

  it(".tab の選択状態は background-color と color が 140ms で遷移する", () => {
    const block = ruleBlock(css, /\.tab\s*\{/);
    expect(block).not.toBeNull();
    const transition = block!.match(/transition\s*:[^;]+;/)?.[0] ?? "";
    expect(transition).toContain("background-color");
    expect(transition).toContain("color");
    expect(transition).toContain("140ms");
  });

  it(".tab:active で scale(0.98) の押下フィードバックがある", () => {
    const block = ruleBlock(css, /\.tab:active\s*\{/);
    expect(block).not.toBeNull();
    expect(block).toContain("scale(0.98)");
  });
});

describe("details アコーディオンのモーション", () => {
  const modules: Array<[string, string]> = [
    ["セグメント構成比", "components/metric-chart/segment-band-chart.module.css"],
    ["当期の見解とトピック", "components/presentation-comparison/presentation-comparison.module.css"],
    ["出典リスト", "components/source-citation/source-list.module.css"],
  ];

  it.each(modules)(
    "%s: interpolate-size で高さのキーワード補間を許可する",
    (_name, rel) => {
      expect(readCss(rel)).toContain("interpolate-size: allow-keywords");
    },
  );

  it.each(modules)(
    "%s: ::details-content が height と opacity を 200ms で遷移する",
    (_name, rel) => {
      const block = ruleBlock(readCss(rel), /::details-content\s*\{/);
      expect(block).not.toBeNull();
      const transition = block!.match(/transition\s*:[^;]+;/)?.[0] ?? "";
      expect(transition).toContain("height");
      expect(transition).toContain("opacity");
      expect(transition).toMatch(/200ms|0\.2s/);
    },
  );
});
