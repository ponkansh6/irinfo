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
    ).toEqual(["営業収益", "営業利益", "当社に帰属する四半期利益"]);
    expect(screen.getAllByRole("table")).toHaveLength(3);
    expect(screen.getAllByRole("img")).toHaveLength(3);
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

  it("グラフ対象外の指標を表示せず、短信の出典と取得日を残す", () => {
    const { container } = render(
      <EarningsSummaryView summary={nttEarningsSummary} />,
    );

    expect(screen.queryByText("48,733,315百万円")).toBeNull();
    expect(screen.queryByText("20.3%")).toBeNull();
    expect(screen.queryByText("税引前中間利益")).toBeNull();

    const citations = screen.getAllByRole("link", { name: nttKessanSource.label });
    expect(citations.length).toBeGreaterThan(0);
    expect(citations[0]).toHaveAttribute("href", nttKessanSource.url);

    const captions = Array.from(container.querySelectorAll("figcaption")).map(
      (caption) => caption.textContent ?? "",
    );
    expect(captions).toHaveLength(3);
    for (const caption of captions) {
      expect(caption).toContain("2026-11-26");
      expect(caption).toContain("単位: 百万円");
      expect(caption).toContain("累計値の差し引き");
      expect(caption).toContain("https://group.ntt/jp/ir/library/results/");
    }
  });
});
