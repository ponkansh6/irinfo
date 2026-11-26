import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PresentationComparison } from "@/components/presentation-comparison/presentation-comparison";
import { presentationComparison, structuredStatement } from "@/lib/data/presentation-comparison";
import type { PresentationComparison as PresentationComparisonData } from "@/lib/data/presentation-comparison";

const PREVIOUS_URL = "https://group.ntt/jp/ir/library/presentation/2026/260806.pdf";
const CURRENT_URL = "https://group.ntt/jp/ir/library/presentation/2026/261104.pdf";
const OUTLOOK_PREVIOUS_URL = "https://group.ntt/jp/ir/library/presentation/2025/260508.pdf";
const PREVIOUS_CONFERENCE_URL =
  "https://group.ntt/jp/corporate/press_conference/2026/08/260806.html";
const OUTLOOK_CONFERENCE_URL =
  "https://group.ntt/jp/corporate/press_conference/2026/05/260508.html";
const CURRENT_CONFERENCE_URL =
  "https://group.ntt/jp/corporate/press_conference/2026/11/261104.html";

function expectText(pattern: string | RegExp) {
  expect(screen.getAllByText(pattern).length).toBeGreaterThan(0);
}

describe("PresentationComparison", () => {
  it("見出し「前期と当期の決算プレゼンテーション比較」を持つ", () => {
    render(<PresentationComparison comparison={presentationComparison} />);
    expect(
      screen.getByRole("heading", {
        level: 2,
        name: "前期と当期の決算プレゼンテーション比較",
      }),
    ).toBeInTheDocument();
  });

  it("3観点の見出しを決まった順序で表示する", () => {
    render(<PresentationComparison comparison={presentationComparison} />);
    expect(
      screen.getAllByRole("heading", { level: 3 }).map((heading) => heading.textContent),
    ).toEqual(["決算に対する会社スタンス", "今後の予想スタンス", "注目トピック"]);
  });

  it("各観点で前期を当期より先に表示する", () => {
    render(<PresentationComparison comparison={presentationComparison} />);
    expect(
      screen.getAllByRole("heading", { level: 4 }).map((heading) => heading.textContent),
    ).toEqual([
      "前期（2026年度第1四半期）",
      "当期（2026年度第2四半期）",
      "前期側（前々期・2025年度通期決算）",
      "当期（2026年度第2四半期）",
      "前期（2026年度第1四半期）",
      "当期（2026年度第2四半期）",
    ]);
  });

  it("比較カードは3ブロック構成で方向を反映した見出しを持つ", () => {
    render(<PresentationComparison comparison={presentationComparison} />);
    expect(
      screen.getAllByRole("heading", { level: 5 }).map((heading) => heading.textContent),
    ).toEqual([
      "全体の推移",
      "増収要因",
      "増益要因",
      "全体の推移",
      "増収要因",
      "減益要因",
      "予想サマリー",
      "増収予想要因",
      "増益・減益予想要因",
      "予想サマリー",
      "増収予想要因",
      "増益予想要因",
    ]);
    for (const oldLabel of [
      "決算発表",
      "利益面",
      "質疑応答から",
      "減益の主因",
      "増収の牽引役",
      "当初予想",
      "決算発表と質疑応答",
      "セグメント別",
      "価格転嫁",
      "業績予想",
      "設備投資",
      "配当見通し",
      "上方修正の範囲",
      "設備投資の使途",
    ]) {
      expect(screen.queryByText(oldLabel)).toBeNull();
    }
  });

  it("構造化された本文の主要な文言と数値を表示する", () => {
    render(<PresentationComparison comparison={presentationComparison} />);

    expectText("「対前年増収・増益」「営業収益は過去最高を更新」");
    expectText("+10.9%");
    expectText("約750億円");
    expectText(/ARPUの改善とMNPのプラス推移/);

    expectText("「対前年増収・減益」");
    expectText("▲12.2%");
    expectText(/グローバル・ソリューション事業に集中した/);
    expectText("1,370億円");
    expectText(/ARPUの改善によりモバイル通信サービス収入の改善基調が継続/);
    expectText("約1,300億円");
    expectText(/グループ全体でも対前年増益・想定通りの進捗/);

    expectText("「対前年増収、EBITDA・営業利益増益、当期利益減益」");
    expectText("15兆600億円");
    expectText(/REIT化に伴う/);

    expectText("通期業績予想を上方修正");
    expectText("+200億円");
    expectText("16期連続増配の予定");
    expectText(/足元の販売の好調や、先日公表したモバイル料金の改定/);
    expectText("設備投資の増額は、上方修正した利益を原資とする。");

    expectText(/令和8年熊本地震への対応/);
    expectText(/GPU over APN Testbed/);
    expectText(/F1「マクラーレン・レーシング」/);
    expectText(/金融事業の再編/);
  });

  it("6記述すべてに出典リンクと取得日を表示する", () => {
    render(<PresentationComparison comparison={presentationComparison} />);
    const links = screen.getAllByRole("link");
    expect(links).toHaveLength(10);
    expect(links.map((link) => link.getAttribute("href"))).toEqual([
      PREVIOUS_URL,
      PREVIOUS_CONFERENCE_URL,
      CURRENT_URL,
      CURRENT_CONFERENCE_URL,
      OUTLOOK_PREVIOUS_URL,
      OUTLOOK_CONFERENCE_URL,
      CURRENT_URL,
      CURRENT_CONFERENCE_URL,
      PREVIOUS_URL,
      CURRENT_URL,
    ]);
    expect(links.every((link) => link.getAttribute("rel") === "noopener noreferrer")).toBe(
      true,
    );
    expect(screen.getAllByText(/取得日: 2026-11-26/)).toHaveLength(10);
  });

  it("出典リンクの名称に資料名を使う", () => {
    render(<PresentationComparison comparison={presentationComparison} />);
    expect(
      screen.getAllByRole("link", {
        name: "2026年度第1四半期決算プレゼンテーション",
      }),
    ).toHaveLength(2);
    expect(
      screen.getAllByRole("link", {
        name: "2026年度第2四半期決算プレゼンテーション",
      }),
    ).toHaveLength(3);
    expect(
      screen.getByRole("link", { name: "2025年度通期決算" }),
    ).toHaveAttribute("href", OUTLOOK_PREVIOUS_URL);
    expect(
      screen.getByRole("link", { name: "2026年度第1四半期決算について(社長記者会見)" }),
    ).toHaveAttribute("href", PREVIOUS_CONFERENCE_URL);
    expect(
      screen.getByRole("link", { name: "2025年度決算について(社長記者会見)" }),
    ).toHaveAttribute("href", OUTLOOK_CONFERENCE_URL);
    expect(
      screen.getAllByRole("link", { name: "2026年度第2四半期決算について(社長記者会見)" }),
    ).toHaveLength(2);
    for (const link of screen.getAllByRole("link", {
      name: "2026年度第2四半期決算について(社長記者会見)",
    })) {
      expect(link).toHaveAttribute("href", CURRENT_CONFERENCE_URL);
    }
  });

  it("長い連続英数字の比較本文と根拠リンクを省略せず表示する", () => {
    const comparison = structuredClone(
      presentationComparison,
    ) as unknown as PresentationComparisonData;
    const entry = comparison[0].previous;
    const longText = `QuarterlyRevenueOutlook2026${"RevenueOutlook2026".repeat(12)}`;
    const finalParagraph = entry.blocks.at(-1)!.paragraphs.at(-1)!;
    finalParagraph.push({ text: longText });
    entry.statement = structuredStatement(entry);

    render(<PresentationComparison comparison={comparison} />);

    expect(
      screen.getByText((_, element) =>
        element?.tagName === "P" && (element.textContent ?? "").includes(longText),
      ),
    ).toBeInTheDocument();
    expect(
      screen
        .getAllByRole("link", { name: "2026年度第1四半期決算プレゼンテーション" })
        .some((link) => link.getAttribute("href") === PREVIOUS_URL),
    ).toBe(true);
  });

  it("遡及の注記は今後の予想スタンスの前期側にのみ表示する", () => {
    render(<PresentationComparison comparison={presentationComparison} />);
    const note = screen.getByText(
      "2026年度第1四半期の資料には通期業績予想の記載がないため、前々期(2025年度通期決算)の資料を用いた。",
    );
    expect(note).toBeInTheDocument();
    const entry = note.closest("article");
    expect(entry).not.toBeNull();
    expect(
      within(entry as HTMLElement).getByRole("heading", {
        name: "前期側（前々期・2025年度通期決算）",
      }),
    ).toBeInTheDocument();
  });

  it("出典が欠けたデータでは途中結果を描画せず失敗する", () => {
    const invalid = structuredClone(
      presentationComparison,
    ) as unknown as PresentationComparisonData;
    delete (invalid[0].previous as { source?: unknown }).source;
    expect(() => render(<PresentationComparison comparison={invalid} />)).toThrow();
    expect(screen.queryByRole("heading", { level: 2 })).not.toBeInTheDocument();
  });
});
