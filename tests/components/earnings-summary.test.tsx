import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { EarningsSummaryView } from "@/components/earnings-summary/earnings-summary";
import { nttEarningsSummary, nttKessanSource } from "@/lib/data/companies/ntt";
import { companyPageEntries } from "@/lib/data/companies/company-registry";
import { QUARTER_LABELS } from "../fixtures/quarterly";

const nttEntry = companyPageEntries.find((e) => e.slug === "ntt")!;

describe("EarningsSummaryView", () => {
  it("3指標×10四半期のグラフと前年同期比較を表示し、旧数値リストを残さない", () => {
    const { container } = render(
      <EarningsSummaryView
        summary={nttEarningsSummary}
        quarterlySeries={nttEntry.earnings.quarterlySeries}
        fcfSeries={nttEntry.earnings.fcfSeries}
        segmentComposition={nttEntry.earnings.segmentComposition}
        description={nttEntry.earnings.description}
      />,
    );

    expect(
      screen.getByRole("heading", { name: "業績グラフ", level: 2 }),
    ).toBeInTheDocument();
    expect(
      screen.getAllByRole("heading", { level: 3 }).map((heading) => heading.textContent),
    ).toEqual(["営業収益", "営業利益", "当社に帰属する四半期利益", "セグメント構成前年同期比比較", "当期の収益から営業利益まで", "当期の営業利益から帰属利益まで", "フリーキャッシュフロー"]);
    expect(screen.getAllByRole("table")).toHaveLength(7);
    const description = container.querySelector<HTMLDetailsElement>("details");
    expect(description).not.toBeNull();
    expect(description?.open).toBe(false);
    expect(description?.querySelector(":scope > p")).toHaveTextContent(/2024年度Q1〜2026年度Q2/);
    expect(description?.querySelector(":scope > p")).not.toHaveTextContent(/公表済み|主要4指標/);
    const descriptionSummary = screen.getByText("対象期間と算出方法");
    fireEvent.click(descriptionSummary);
    expect(description?.open).toBe(true);
    expect(
      within(description as HTMLElement).getByText(/2024年度Q1〜2026年度Q2/),
    ).toBeInTheDocument();
    expect(
      within(description as HTMLElement).getByText(/Q1が累計値.*Q2以降は直前四半期までの累計値との差/),
    ).toBeInTheDocument();
    expect(description?.querySelector(":scope > p")).toHaveTextContent(/4期MAは直近4四半期の単独値の平均/);
    expect(screen.getByText("2025年度 第2四半期（中間期累計）")).toBeInTheDocument();
    expect(screen.getByText("2026年度 第2四半期（中間期累計）")).toBeInTheDocument();
    expect(screen.queryByText("+8.7%")).toBeNull();

    const revenueTable = screen.getByRole("table", { name: /営業収益/ });
    for (const label of QUARTER_LABELS) {
      expect(within(revenueTable).getByRole("rowheader", { name: label })).toBeInTheDocument();
    }
    expect(within(revenueTable).getAllByRole("row")).toHaveLength(12);
  });

  it("グラフ対象外の指標を表示せず、出典をセクション末尾に1回だけまとめる", () => {
    const { container } = render(
      <EarningsSummaryView
        summary={nttEarningsSummary}
        quarterlySeries={nttEntry.earnings.quarterlySeries}
        fcfSeries={nttEntry.earnings.fcfSeries}
        segmentComposition={nttEntry.earnings.segmentComposition}
        description={nttEntry.earnings.description}
      />,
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

    const figures = Array.from(container.querySelectorAll("figure"));
    expect(figures).toHaveLength(7);
    const captions = figures.map((figure) => ({
      heading: figure.querySelector("h3")?.textContent,
      text: figure.querySelector("figcaption")?.textContent ?? "",
    }));
    const quarterlyCaptions = captions.filter(
      ({ heading }) => ["営業収益", "営業利益", "当社に帰属する四半期利益"].includes(heading ?? ""),
    );
    expect(quarterlyCaptions).toHaveLength(3);
    for (const { heading, text: caption } of quarterlyCaptions) {
      expect(caption).toBe("");
      const figure = figures.find((item) => item.querySelector("h3")?.textContent === heading)!;
      expect(figure.querySelector("svg desc")?.textContent).toContain("単位: 百万円");
      expect(figure.querySelector("svg title")?.textContent).toContain(heading);
    }

    const fcfCaption = captions.find(
      ({ heading }) => heading === "フリーキャッシュフロー",
    )?.text;
    expect(fcfCaption).toBe(
      "FCF＝営業CF－設備投資額。設備投資は符号を反転して表示。",
    );
    expect(fcfCaption).not.toContain("単位: 百万円");
    expect(fcfCaption).not.toContain("累計値の差し引き");
    expect(fcfCaption).not.toContain("2026年度はQ2まで公表済み");

    for (const { text: caption } of captions) {
      expect(caption).not.toContain("2026-11-26");
      expect(caption).not.toContain("https://");
    }
    const segmentCaption = captions.find(({ heading }) => heading === "セグメント構成前年同期比比較")?.text ?? "";
    expect(segmentCaption).not.toContain("前年同期と比較します");
    expect(segmentCaption).toContain("詳細と注釈");
    expect(segmentCaption).toContain("単位: 百万円");
    expect(segmentCaption).not.toContain("2026-11-26");
    expect(segmentCaption).not.toContain("https://");

    const segmentFigure = figures.find((figure) => figure.querySelector("h3")?.textContent === "セグメント構成前年同期比比較")!;
    expect(segmentFigure.querySelector("figcaption > p")).toBeNull();
    expect(segmentFigure.querySelector("figcaption details")?.textContent).toContain("決算短信");

    const operatingFigure = figures.find((figure) => figure.querySelector("h3")?.textContent === "当期の収益から営業利益まで")!;
    const attributableFigure = figures.find((figure) => figure.querySelector("h3")?.textContent === "当期の営業利益から帰属利益まで")!;
    expect(operatingFigure.querySelector("h3")?.textContent).toBe("当期の収益から営業利益まで");
    expect(attributableFigure.querySelector("h3")?.textContent).toBe("当期の営業利益から帰属利益まで");
    const operatingTable = within(operatingFigure).getByRole("table");
    const attributableTable = within(attributableFigure).getByRole("table");
    const operatingRows = Array.from(operatingTable.querySelectorAll<HTMLTableRowElement>("tbody tr"));
    const attributableRows = Array.from(attributableTable.querySelectorAll<HTMLTableRowElement>("tbody tr"));
    expect(operatingRows.map((row) => row.cells[1]?.textContent)).toEqual([
      "営業収益",
      "人件費",
      "減価償却費・除却費",
      "経費",
      "その他",
      "営業利益",
    ]);
    expect(attributableRows.map((row) => row.cells[1]?.textContent)).toEqual([
      "営業利益",
      "金融収益・費用",
      "法人税等",
      "持分関連",
      "当社に帰属する中間利益",
    ]);
    expect(operatingRows.map((row) => row.cells[0]?.textContent)).toEqual([
      "合計",
      ...Array(4).fill("収益→営業利益"),
      "合計",
    ]);
    expect(attributableRows.map((row) => row.cells[0]?.textContent)).toEqual([
      "合計",
      ...Array(3).fill("営業利益→帰属利益"),
      "合計",
    ]);
    expect(operatingRows.slice(1, 5).map((row) => row.cells[2]?.textContent)).toEqual([
      "-1,720,337百万円",
      "-959,602百万円",
      "-3,762,494百万円",
      "-89,648百万円",
    ]);
    expect(attributableRows.slice(1, 4).map((row) => row.cells[2]?.textContent)).toEqual([
      "-98,377百万円",
      "-251,907百万円",
      "+20,404百万円",
    ]);
  });

  it("区間内訳の合計が不一致ならその区間だけ一括表示に戻す", () => {
    const breakdown = nttEarningsSummary.profitBreakdown!;
    const summaryWithMismatchedOperatingItems = {
      ...nttEarningsSummary,
      profitBreakdown: {
        ...breakdown,
        operating: breakdown.operating.map((item, index) =>
          // 四捨五入許容（1百万円）を超える不一致にする
          index === 0 ? { ...item, value: item.value + 2 } : item,
        ),
      },
    };
    const { container } = render(
      <EarningsSummaryView
        summary={summaryWithMismatchedOperatingItems}
        quarterlySeries={nttEntry.earnings.quarterlySeries}
        fcfSeries={nttEntry.earnings.fcfSeries}
        segmentComposition={nttEntry.earnings.segmentComposition}
        description={nttEntry.earnings.description}
      />,
    );

    const figures = Array.from(container.querySelectorAll("figure"));
    const operatingTable = within(figures.find((figure) => figure.querySelector("h3")?.textContent === "当期の収益から営業利益まで")!).getByRole("table");
    const attributableTable = within(figures.find((figure) => figure.querySelector("h3")?.textContent === "当期の営業利益から帰属利益まで")!).getByRole("table");
    const operatingRows = Array.from(operatingTable.querySelectorAll<HTMLTableRowElement>("tbody tr"));
    const attributableRows = Array.from(attributableTable.querySelectorAll<HTMLTableRowElement>("tbody tr"));
    expect(operatingRows.map((row) => row.cells[1]?.textContent)).toEqual([
      "営業収益",
      "営業収益から営業利益への増減",
      "営業利益",
    ]);
    expect(attributableRows.map((row) => row.cells[1]?.textContent)).toEqual([
      "営業利益",
      "金融収益・費用",
      "法人税等",
      "持分関連",
      "当社に帰属する中間利益",
    ]);
    expect(attributableRows[1]?.cells[2]?.textContent).toBe("-98,377百万円");
  });

  it("FCFを利益要因グラフの後に置き、セグメント比較は見出しに表示する", () => {
    const { container } = render(
      <EarningsSummaryView
        summary={nttEarningsSummary}
        quarterlySeries={nttEntry.earnings.quarterlySeries}
        fcfSeries={nttEntry.earnings.fcfSeries}
        segmentComposition={nttEntry.earnings.segmentComposition}
        description={nttEntry.earnings.description}
      />,
    );

    const figures = Array.from(container.querySelectorAll("figure"));
    expect(figures).toHaveLength(7);
    expect(figures[3]?.querySelector("h3")?.textContent).toBe("セグメント構成前年同期比比較");
    expect(figures[4]?.querySelector("h3")?.textContent).toBe("当期の収益から営業利益まで");
    expect(figures[5]?.querySelector("h3")?.textContent).toBe("当期の営業利益から帰属利益まで");
    expect(figures[6]?.querySelector("h3")?.textContent).toBe("フリーキャッシュフロー");

    const description = container
      .querySelector("#earnings-summary-heading")
      ?.parentElement?.querySelector(":scope > details");
    expect(description?.textContent).not.toContain("セグメント構成前年同期比比較");
    expect(description?.textContent).not.toContain("第2四半期");
  });
});
