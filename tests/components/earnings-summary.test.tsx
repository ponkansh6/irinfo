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


describe("費用の上向き表示", () => {
  it("営業費用・純金融費用・法人税等・調整後支払利息を費用が正になる向きで表示する", () => {
    const expenseBase = nttEntry.earnings.expenseQuarterlySeries![0]!;
    const expense = {
      ...expenseBase,
      key: "synthetic-expense",
      label: "合成費用",
      points: expenseBase.points.map((point, index) => ({
        ...point,
        value: index < 4 ? [-120, 15, 0, null][index]! : -10,
      })),
    };
    const expenseAverage = {
      key: expense.key,
      label: expense.label,
      unit: expense.unit,
      points: expense.points.map((point, index) => ({
        ...point,
        value: index < 2 ? [-30, null][index]! : -10,
      })),
    };
    const adjustmentBase = nttEntry.earnings.earningsAdjustmentQuarterlySeries![0]!;
    const adjustmentInputs: [string, string, number, number][] = [
      ["earnings-adjustment-finance-net", "金融収益・費用", -20, 8],
      ["earnings-adjustment-income-tax", "法人税等", -30, 5],
      ["ntt-adjusted-interest-estimate", "調整後支払利息（推計）", -7, 0],
    ];
    const adjustment = adjustmentInputs.map(([key, label, first, second]) => ({
      ...adjustmentBase,
      key,
      label,
      points: adjustmentBase.points.map((point, index) => ({
        ...point,
        value: index < 4 ? [first, second, 0, null][index]! : -1,
      })),
    }));
    const adjustmentAverages = adjustment.map((series) => ({
      key: series.key,
      label: series.label,
      unit: series.unit,
      points: series.points.map((point) => ({ ...point, value: point.value })),
    }));

    render(
      <EarningsSummaryView
        summary={nttEarningsSummary}
        quarterlySeries={[]}
        expenseQuarterlySeries={[expense]}
        expenseQuarterlyMovingAverageSeries={[expenseAverage]}
        earningsAdjustmentQuarterlySeries={adjustment}
        earningsAdjustmentQuarterlyMovingAverageSeries={adjustmentAverages}
        fcfSeries={nttEntry.earnings.fcfSeries}
        segmentComposition={nttEntry.earnings.segmentComposition}
        description={nttEntry.earnings.description}
      />,
    );

    const expenseFigure = screen.getByRole("heading", { name: "合成費用" }).closest("figure")!;
    const expenseTable = within(expenseFigure).getByRole("table", { name: /合成費用の四半期別業績/ });
    expect(within(expenseTable).getAllByRole("row")[1]).toHaveTextContent("120");
    expect(within(expenseTable).getAllByRole("row")[2]).toHaveTextContent("-15");
    expect(within(expenseTable).getAllByRole("row")[3]).toHaveTextContent("0");
    expect(within(expenseTable).getAllByRole("row")[4]).toHaveTextContent("—");
    const baseline = Array.from(expenseFigure.querySelectorAll("svg line")).find((line) =>
      (line.getAttribute("class") ?? "").includes("baseline"),
    )!;
    const zeroY = Number(baseline.getAttribute("y1"));
    const firstBar = expenseFigure.querySelector("svg rect")!;
    expect(Number(firstBar.getAttribute("y"))).toBeLessThan(zeroY);
    expect(Number(firstBar.getAttribute("y")) + Number(firstBar.getAttribute("height"))).toBeCloseTo(zeroY);
    fireEvent.click(within(expenseFigure).getByRole("tab", { name: "4期MA" }));
    expect(within(expenseFigure).getByRole("table", { name: /合成費用の4期移動平均/ })).toHaveTextContent("30");

    const financeFigure = screen.getByRole("heading", { name: "純金融費用（金融費用−金融収益）" }).closest("figure")!;
    const financeTable = within(financeFigure).getByRole("table");
    expect(within(financeTable).getAllByRole("row")[1]).toHaveTextContent("20");
    expect(within(financeTable).getAllByRole("row")[2]).toHaveTextContent("-8");
    expect(financeFigure.textContent).toContain("費用超過は正");

    const taxFigure = screen.getByRole("heading", { name: "法人税等" }).closest("figure")!;
    const taxTable = within(taxFigure).getByRole("table");
    expect(within(taxTable).getAllByRole("row")[1]).toHaveTextContent("30");
    expect(within(taxTable).getAllByRole("row")[2]).toHaveTextContent("-5");

    const interestFigure = screen.getByRole("heading", { name: "調整後支払利息（推計）" }).closest("figure")!;
    expect(within(interestFigure).getByRole("table")).toHaveTextContent("7");
    // 元データは符号付き寄与のまま保持する。
    expect(expense.points[0]?.value).toBe(-120);
    expect(adjustment[0]?.points[0]?.value).toBe(-20);
  });
});

describe("全欠測系列と系列別出典", () => {
  it("全点欠測の営業費用系列は描画せず、第2系列だけの出典も一覧に残す", () => {
    const base = nttEntry.earnings.expenseQuarterlySeries![0]!;
    const valid = { ...base, key: "valid-expense", label: "有効費用",
      sources: [{ label: "第1系列資料", url: "https://example.com/first", retrievedAt: "2026-12-30", docType: "その他" as const }] };
    const missing = { ...base, key: "missing-expense", label: "全欠測費用",
      points: base.points.map((point) => ({ ...point, value: null })) };
    const second = { ...base, key: "second-expense", label: "第2費用",
      sources: [{ label: "第2系列資料", url: "https://example.com/second", retrievedAt: "2026-12-30", docType: "その他" as const }] };
    render(
      <EarningsSummaryView
        summary={nttEarningsSummary}
        quarterlySeries={nttEntry.earnings.quarterlySeries}
        fcfSeries={nttEntry.earnings.fcfSeries}
        segmentComposition={nttEntry.earnings.segmentComposition}
        description={nttEntry.earnings.description}
        expenseQuarterlySeries={[valid, missing, second]}
      />,
    );
    expect(screen.getByRole("heading", { name: "有効費用" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "全欠測費用" })).toBeNull();
    expect(screen.getByRole("link", { name: /第2系列資料/ })).toHaveAttribute("href", "https://example.com/second");
  });
});

describe("事業概要注釈（グループ）", () => {
  it("算出方法を閉じたまま各グラフの概要を個別に開け、隣事業の企業名が混ざらない", () => {
    const hitachi = companyPageEntries.find((e) => e.slug === "hitachi")!;
    render(
      <EarningsSummaryView
        summary={hitachi.summary}
        quarterlySeries={hitachi.earnings.quarterlySeries}
        fcfSeries={hitachi.earnings.fcfSeries}
        segmentQuarterlySeries={hitachi.earnings.segmentQuarterlySeries}
        segmentQuarterlyMovingAverageSeries={hitachi.earnings.segmentQuarterlyMovingAverageSeries}
        segmentQuarterlyContext={hitachi.earnings.segmentQuarterlyContext}
        segmentComposition={hitachi.earnings.segmentComposition}
        description={hitachi.earnings.description}
      />,
    );
    const methodology = screen.getByText("算出方法と補足").closest("details")!;
    expect(methodology.open).toBe(false);
    const summaries = screen.getAllByText("事業内容・主な構成企業");
    expect(summaries).toHaveLength(4);
    fireEvent.click(summaries[2]!); // モビリティ
    const opened = summaries[2]!.closest("details")!;
    expect(opened.open).toBe(true);
    expect(within(opened).getByText(/Hitachi Rail/)).toBeInTheDocument();
    expect(within(opened).queryByText(/日立ハイテク/)).toBeNull();
    expect(summaries[0]!.closest("details")!.open).toBe(false);
    expect(methodology.open).toBe(false);
    // 10%未満（その他・全社及び消去）の概要は残らない
    expect(screen.queryByText(/主な構成企業.*その他/)).toBeNull();
  });
});
