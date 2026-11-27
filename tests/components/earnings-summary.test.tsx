import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { EarningsSummaryView } from "@/components/earnings-summary/earnings-summary";
import { nttEarningsSummary, nttKessanSource } from "@/lib/data/companies/ntt";
import { QUARTER_LABELS } from "../fixtures/quarterly";

describe("EarningsSummaryView", () => {
  it("3指標×10四半期のグラフを表示し、旧数値リストを残さない", () => {
    render(<EarningsSummaryView summary={nttEarningsSummary} />);

    expect(
      screen.getByRole("heading", { name: "決算概要", level: 2 }),
    ).toBeInTheDocument();
    expect(
      screen.getAllByRole("heading", { level: 3 }).map((heading) => heading.textContent),
    ).toEqual(["営業収益", "営業利益", "当社に帰属する四半期利益", "フリーキャッシュフロー"]);
    expect(screen.getAllByRole("table")).toHaveLength(4);
    expect(screen.getAllByRole("img")).toHaveLength(4);
    expect(screen.getAllByText(/2026年度はQ2まで公表済み/).length).toBeGreaterThan(0);
    expect(screen.queryByText("前年同期")).toBeNull();
    expect(screen.queryByText("前年同期比")).toBeNull();
    expect(screen.queryByText("+8.7%")).toBeNull();

    const revenueTable = screen.getByRole("table", { name: /営業収益/ });
    for (const label of QUARTER_LABELS) {
      expect(within(revenueTable).getByRole("rowheader", { name: label })).toBeInTheDocument();
    }
    expect(within(revenueTable).getAllByRole("row")).toHaveLength(12);
  });

  it("グラフ対象外の指標を表示せず、出典をセクション末尾に1回だけまとめる", () => {
    const { container } = render(
      <EarningsSummaryView summary={nttEarningsSummary} />,
    );

    expect(screen.queryByText("48,733,315百万円")).toBeNull();
    expect(screen.queryByText("20.3%")).toBeNull();
    expect(screen.queryByText("税引前中間利益")).toBeNull();

    const sourceLists = screen.getAllByRole("list", { name: "出典" });
    expect(sourceLists).toHaveLength(1);
    const sources = within(sourceLists[0]!).getAllByRole("link");
    expect(sources).toHaveLength(10);
    const hrefs = sources.map((link) => link.getAttribute("href") ?? "");
    expect(new Set(hrefs).size).toBe(hrefs.length);
    for (const [index, link] of sources.entries()) {
      expect(link.textContent ?? "").not.toContain("https://");
      expect((link.textContent ?? "").length).toBeGreaterThan(0);
      expect(hrefs[index]!).toMatch(/^https:\/\/group\.ntt\/jp\/ir\/library\/results\//);
      expect(link).toHaveAttribute("target", "_blank");
    }
    expect(screen.getAllByRole("link", { name: nttKessanSource.label })).toHaveLength(1);

    expect(container.textContent).toContain("取得日: 2026-11-26");
    expect(container.textContent).toContain("2026年度はQ2まで公表済み");
    expect(container.textContent).not.toContain("https://");

    const captions = Array.from(container.querySelectorAll("figcaption")).map(
      (caption) => caption.textContent ?? "",
    );
    expect(captions).toHaveLength(4);
    for (const caption of captions) {
      expect(caption).toContain("単位: 百万円");
      expect(caption).toContain("累計値の差し引き");
      expect(caption).not.toContain("決算短信");
      expect(caption).not.toContain("2026-11-26");
      expect(caption).not.toContain("https://");
    }
  });
});
