import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FcfChart } from "@/components/metric-chart/fcf-chart";
import {
  getFreeCashFlowSeries,
  getFreeCashFlowMovingAverageSeries,
  type FcfSeries,
} from "@/lib/data/companies/ntt-quarterly";
import { companyPageEntries } from "@/lib/data/companies/company-registry";

const fcfSeries = getFreeCashFlowSeries();

type ViewportMetrics = {
  clientWidth: number;
  scrollWidth: number;
  isWide: boolean;
};

function mockViewportMetrics({
  clientWidth,
  scrollWidth,
  isWide,
}: ViewportMetrics) {
  vi.stubGlobal(
    "matchMedia",
    vi.fn().mockReturnValue({ matches: isWide }),
  );
  vi.stubGlobal(
    "ResizeObserver",
    class {
      constructor(private readonly callback: ResizeObserverCallback) {}

      observe(target: Element) {
        Object.defineProperties(target, {
          clientWidth: { configurable: true, value: clientWidth },
          scrollWidth: { configurable: true, value: scrollWidth },
        });
        this.callback([], this);
      }

      unobserve() {}
      disconnect() {}
    },
  );
}

function chartBars(container: HTMLElement) {
  return Array.from(container.querySelectorAll("svg rect")).filter((rect) =>
    (rect.getAttribute("class") ?? "").includes("bar"),
  );
}

function distinctiveSeries(): FcfSeries {
  const values = [
    { operatingCashFlow: 100, capitalExpenditures: 40, value: 60 },
    { operatingCashFlow: -50, capitalExpenditures: 20, value: -70 },
    { operatingCashFlow: 0, capitalExpenditures: 0, value: 0 },
    { operatingCashFlow: 30, capitalExpenditures: -20, value: 50 },
  ];

  return {
    ...fcfSeries,
    points: fcfSeries.points.map((point, index) => ({
      ...point,
      ...values[index],
    })),
  };
}

describe("FcfChart", () => {
  beforeEach(() => {
    mockViewportMetrics({ clientWidth: 640, scrollWidth: 720, isWide: true });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("4. 10四半期それぞれに営業CFと設備投資の棒を描く", () => {
    const { container } = render(<FcfChart series={fcfSeries} />);
    expect(chartBars(container)).toHaveLength(20);
  });

  it("5. 営業CFとFCFは元の符号で、設備投資の棒だけ符号を反転して配置する", () => {
    const series = distinctiveSeries();
    const { container } = render(<FcfChart series={series} />);
    const bars = chartBars(container);
    const baseline = Array.from(container.querySelectorAll("svg line")).find(
      (line) => (line.getAttribute("class") ?? "").includes("baseline"),
    );
    expect(baseline).toBeDefined();
    const zeroY = Number(baseline?.getAttribute("y1"));

    const markers = Array.from(container.querySelectorAll("svg circle")).filter(
      (circle) => (circle.getAttribute("class") ?? "").includes("marker"),
    );
    expect(markers).toHaveLength(10);

    for (const [index, point] of series.points.entries()) {
      const operatingBar = bars[index * 2]!;
      const investmentBar = bars[index * 2 + 1]!;
      const operatingY = Number(operatingBar.getAttribute("y"));
      const operatingHeight = Number(operatingBar.getAttribute("height"));
      const investmentY = Number(investmentBar.getAttribute("y"));
      const investmentHeight = Number(investmentBar.getAttribute("height"));
      const markerY = Number(markers[index]?.getAttribute("cy"));

      if (point.operatingCashFlow > 0) {
        expect(operatingY + operatingHeight).toBeCloseTo(zeroY);
        expect(operatingY).toBeLessThan(zeroY);
      } else if (point.operatingCashFlow < 0) {
        expect(operatingY).toBeCloseTo(zeroY);
        expect(operatingY + operatingHeight).toBeGreaterThan(zeroY);
      } else {
        expect(operatingHeight).toBe(0);
      }

      const plottedInvestment = -point.capitalExpenditures;
      if (plottedInvestment > 0) {
        expect(investmentY).toBeLessThan(zeroY);
        expect(investmentY + investmentHeight).toBeCloseTo(zeroY);
      } else if (plottedInvestment < 0) {
        expect(investmentY).toBeCloseTo(zeroY);
        expect(investmentY + investmentHeight).toBeGreaterThan(zeroY);
      } else {
        expect(investmentHeight).toBe(0);
      }

      if (point.value > 0) expect(markerY).toBeLessThan(zeroY);
      else if (point.value < 0) expect(markerY).toBeGreaterThan(zeroY);
      else expect(markerY).toBeCloseTo(zeroY);
    }

    const line = container.querySelector("svg polyline");
    const lineCoordinates = (line?.getAttribute("points") ?? "")
      .trim()
      .split(/\s+/)
      .map((pair) => pair.split(",").map(Number));
    expect(lineCoordinates).toHaveLength(10);
    markers.forEach((marker, index) => {
      expect(Number(marker.getAttribute("cx"))).toBeCloseTo(lineCoordinates[index]![0]!);
      expect(Number(marker.getAttribute("cy"))).toBeCloseTo(lineCoordinates[index]![1]!);
    });
  });

  it("6. 凡例は棒2系列と線・点のFCFを形状でも対応づける", () => {
    const { container } = render(<FcfChart series={fcfSeries} />);
    const legend = container.querySelector("svg g[class*='legend']");
    expect(legend).not.toBeNull();

    const items = Array.from(legend?.querySelectorAll(":scope > g") ?? []);
    const itemFor = (label: string) =>
      items.find((item) => item.querySelector("text")?.textContent === label);

    expect(itemFor("営業CF")?.querySelector("rect")).not.toBeNull();
    expect(itemFor("設備投資")?.querySelector("rect")).not.toBeNull();
    expect(itemFor("FCF")?.querySelector("line")).not.toBeNull();
    expect(itemFor("FCF")?.querySelector("circle")).not.toBeNull();
  });

  it("7. FCFの10個のマーカーと折れ線を同じ順序で保つ", () => {
    const { container } = render(<FcfChart series={fcfSeries} />);
    const line = container.querySelector("svg polyline");
    const points = (line?.getAttribute("points") ?? "")
      .trim()
      .split(/\s+/);
    expect(points).toHaveLength(10);
    expect(
      container.querySelectorAll("svg circle[class*='marker']"),
    ).toHaveLength(10);
  });

  it("8. キャプションはFCFの式と設備投資の表示符号だけを簡潔に説明する", () => {
    const { container } = render(<FcfChart series={fcfSeries} />);
    const caption = container.querySelector("figcaption");
    expect(caption?.textContent?.trim()).toBe(
      "FCF＝営業CF－設備投資額。設備投資は符号を反転して表示。",
    );
    expect(caption?.textContent).not.toContain("百万円");
    expect(caption?.textContent).not.toContain("2026年度はQ2まで公表済み");
  });

  it("9. SVGのtitleは対象期間、descは系列と符号の読み方を要約する", () => {
    render(<FcfChart series={fcfSeries} />);
    const svg = screen.getByRole("img", { name: /フリーキャッシュフロー/ });
    expect(svg.querySelector("title")?.textContent).toContain("2024年度Q1〜2026年度Q2");
    const description = svg.querySelector("desc")?.textContent ?? "";
    expect(description).toContain("営業CF");
    expect(description).toContain("設備投資");
    expect(description).toContain("FCF");
    expect(description).toContain("百万円");
    expect(description).toContain("表");
    for (const point of fcfSeries.points) {
      expect(description).not.toContain(point.label);
    }
    expect(description).not.toContain("2026年度はQ2まで公表済み");
  });

  it("10. 単位はSVG内に表示し、最新公表期をキャプションに重ねない", () => {
    const { container } = render(<FcfChart series={fcfSeries} />);
    const figure = container.querySelector("figure");
    expect(figure).not.toBeNull();
    const svgTexts = Array.from(container.querySelectorAll("svg text"));
    expect(svgTexts.filter((text) => text.textContent === "（百万円）")).toHaveLength(1);
    const latestPeriodNotes = Array.from(figure?.querySelectorAll("p") ?? []).filter(
      (text) => text.textContent?.trim() === "2026年度はQ2まで公表済み",
    );
    expect(latestPeriodNotes).toHaveLength(0);
    expect(figure?.querySelector("svg")?.textContent).not.toContain(
      "2026年度はQ2まで公表済み",
    );

    const caption = figure?.querySelector("figcaption")?.textContent ?? "";
    expect(caption).not.toContain("百万円");
    expect(caption).not.toContain("2026年度はQ2まで公表済み");
  });

  it("11. 全期の値表は元の設備投資額と単位を参照できる", () => {
    const { container } = render(<FcfChart series={fcfSeries} />);
    const table = container.querySelector("table");
    expect(table).not.toBeNull();
    expect(table?.closest("[aria-hidden='true']")).toBeNull();
    expect(table?.querySelector("caption")?.textContent).toContain("四半期別推移");
    expect(
      Array.from(table?.querySelectorAll("thead th") ?? []).map((cell) => cell.textContent),
    ).toEqual(["四半期", "営業CF", "設備投資額", "FCF"]);
    expect(table?.querySelectorAll("tbody tr")).toHaveLength(10);
    expect(table?.textContent).toContain("566,096");
    expect(table?.textContent).toContain("百万円");
  });

  it("12. 実際にoverflowするviewportだけが名前・tabStop・案内参照を持つ", () => {
    mockViewportMetrics({ clientWidth: 640, scrollWidth: 720, isWide: true });
    render(<FcfChart series={fcfSeries} />);
    const region = screen.getByRole("region", {
      name: /フリーキャッシュフロー/,
    });
    expect(region).toBeInTheDocument();
    expect(region).toHaveAttribute("tabindex", "0");
    const descriptionId = region.getAttribute("aria-describedby");
    expect(descriptionId).not.toBeNull();
    expect(document.getElementById(descriptionId!)).toHaveTextContent(
      "グラフは横にスクロールできます",
    );
    expect(
      screen.getByRole("img", { name: /フリーキャッシュフロー/ }),
    ).toBeInTheDocument();
  });

  it("13. 内容幅がviewportに収まる場合は不要なtabStopと案内参照を持たない", () => {
    mockViewportMetrics({ clientWidth: 720, scrollWidth: 720, isWide: true });
    const { container } = render(<FcfChart series={fcfSeries} />);
    const viewport = container.querySelector("figure > div");
    expect(viewport).not.toBeNull();
    expect(viewport).not.toHaveAttribute("tabindex");
    expect(viewport).not.toHaveAttribute("aria-describedby");
    expect(viewport).not.toHaveAttribute("aria-label");
    expect(viewport).not.toHaveAttribute("role", "region");
    expect(
      screen.queryByRole("region", { name: /フリーキャッシュフロー/ }),
    ).not.toBeInTheDocument();
  });

  it("14. 480px以下では実測overflowがあってもviewportをtabStopにしない", () => {
    mockViewportMetrics({ clientWidth: 320, scrollWidth: 720, isWide: false });
    const { container } = render(<FcfChart series={fcfSeries} />);
    const viewport = container.querySelector("figure > div");
    expect(viewport).not.toBeNull();
    expect(viewport).not.toHaveAttribute("tabindex");
    expect(viewport).not.toHaveAttribute("aria-describedby");
    expect(viewport).not.toHaveAttribute("aria-label");
    expect(viewport).not.toHaveAttribute("role", "region");
  });

  it("期間ラベルと年度グループが表示される", () => {
    const { container } = render(<FcfChart series={fcfSeries} />);
    const textContent = container.textContent ?? "";
    expect(textContent).toContain("2024年度");
    expect(textContent).toContain("2025年度");
    expect(textContent).toContain("2026年度");
    expect(textContent).toContain("Q1");
    expect(textContent).toContain("Q2");
  });

  it("4期平均ビューで営業CF・設備投資・FCFを同じ四半期軸に表示する", () => {
    mockViewportMetrics({ clientWidth: 390, scrollWidth: 390, isWide: false });
    const movingAveragePoints = getFreeCashFlowMovingAverageSeries();
    const { container } = render(
      <FcfChart series={fcfSeries} movingAveragePoints={movingAveragePoints} />,
    );

    const quarterlyTable = screen.getByRole("table", { name: /四半期別推移/ });
    expect(screen.getAllByRole("tab")).toHaveLength(2);
    const quarterlyFirstRow = within(quarterlyTable).getAllByRole("row")[1]!;
    expect(quarterlyFirstRow).toHaveTextContent("2024年度Q1");
    expect(quarterlyFirstRow).toHaveTextContent("195,134");
    expect(quarterlyFirstRow).toHaveTextContent("566,096");
    expect(quarterlyFirstRow).toHaveTextContent("-370,962");

    fireEvent.click(screen.getByRole("tab", { name: "4期MA" }));
    const table = screen.getByRole("table", { name: /4期移動平均/ });
    expect(
      within(table)
        .getAllByRole("columnheader")
        .map((header) => header.textContent),
    ).toEqual(["四半期", "営業CF", "設備投資額", "FCF"]);
    expect(within(table).getAllByRole("row")).toHaveLength(11);
    expect(within(table).getAllByRole("row")[1]).toHaveTextContent("2024年度Q1");
    expect(table).toHaveTextContent("557,104.25");
    expect(table).toHaveTextContent("528,226.5");
    expect(table).toHaveTextContent("28,877.75");
    const zeroY = Number(container.querySelector("line[class*='baseline']")!.getAttribute("y1"));
    const capExLine = container.querySelector("polyline[class*='capExLine']")!;
    const coordinates = capExLine.getAttribute("points")!.split(" ");
    const markers = container.querySelectorAll("circle[class*='capExMarker']");
    expect(markers).toHaveLength(movingAveragePoints.length);
    markers.forEach((marker, i) => {
      const y = Number(marker.getAttribute("cy"));
      expect(y).toBeGreaterThan(zeroY);
      expect(y).toBeCloseTo(Number(coordinates[i].split(",")[1]));
    });
    expect(container.querySelector("figcaption")).toHaveTextContent("設備投資は符号を反転して表示。");

    const compactLabels = Array.from(
      container.querySelectorAll("svg text[class*='shortLabel']"),
    ).map((text) => text.textContent ?? "");
    expect(compactLabels).toEqual(fcfSeries.points.map((point) => `Q${point.quarter}`));
    expect(container.querySelectorAll("svg polyline")).toHaveLength(3);
    expect(container.querySelectorAll("svg rect")).toHaveLength(0);

    fireEvent.click(screen.getByRole("tab", { name: "四半期" }));
    expect(screen.getByRole("table", { name: /四半期別推移/ })).toBeInTheDocument();
  });

  it.each([
    ["ntt", "FCF（営業CF＋投資CF）", "通期", "2025年度", "-403,900", 2],
    ["softbank", "調整後フリー・キャッシュ・フロー", "通期", "2025年度", "609,200", 2],
    ["kddi", "基礎フリー・キャッシュ・フロー", "四半期単独", "2025年度Q3", "-72,243", 6],
  ] as const)("%sの会社開示に切り替えて実績と出典を確認し、通常FCFへ戻る", (slug, title, period, label, amount, count) => {
    const { fcfSeries: series, fcfMovingAveragePoints, companyFcf } =
      companyPageEntries.find((entry) => entry.slug === slug)!.earnings;
    render(<FcfChart series={series} movingAveragePoints={fcfMovingAveragePoints} companyFcf={companyFcf} />);

    const regular = screen.getByRole("table").textContent;
    const quarterly = screen.getByRole("tab", { name: "四半期", selected: true });
    expect(screen.getAllByRole("tab").map((tab) => tab.textContent)).toEqual(["四半期", "4期MA", "会社開示FCF"]);
    fireEvent.keyDown(quarterly, { key: "End" });
    const selected = screen.getByRole("tab", { name: "会社開示FCF", selected: true });
    expect(selected).toHaveFocus();
    const panel = screen.getByRole("tabpanel", { name: "会社開示FCF" });
    expect(panel.id).toBe(selected.getAttribute("aria-controls"));
    expect(screen.getByRole("heading", { name: title })).toBeInTheDocument();
    expect(panel).toHaveTextContent(period);
    const graph = screen.getByRole("img");
    expect(graph.querySelectorAll("rect > title")).toHaveLength(count);
    expect(within(graph).getByText(amount, { selector: "text" })).toBeInTheDocument();
    expect(screen.getByRole("img").querySelector("polyline")).toBeNull();
    expect(screen.queryByText("調整後営業CF")).toBeNull();
    const disclosure = within(panel).getByText("会社開示の値・定義と出典");
    expect(disclosure.closest("details")?.open).toBe(false);
    fireEvent.click(disclosure);
    expect(screen.getByRole("table")).toHaveTextContent(`${label}${amount}百万円`);
    expect(screen.getByRole("table").querySelectorAll("tbody tr")).toHaveLength(count);
    expect(screen.getByRole("link")).toHaveAttribute("href", companyFcf.source.url);
    fireEvent.click(screen.getByRole("tab", { name: "4期MA" }));
    expect(screen.getByRole("img").querySelectorAll("polyline")).toHaveLength(3);
    expect(screen.queryByText("会社開示の値・定義と出典")).toBeNull();
    fireEvent.click(quarterly);
    expect(screen.getByRole("table").textContent).toBe(regular);
  });

  it("会社開示がゼロの1期だけでも表示し、全欠測ならタブを作らない（合成データ）", () => {
    const { companyFcf } = companyPageEntries.find(({ slug }) => slug === "ntt")!.earnings;
    if (companyFcf.status !== "reported") throw new Error("missing disclosure");
    const single = (value: number | null) => ({
      ...companyFcf,
      points: [{ label: "2025年度", value }],
    });
    const { rerender } = render(<FcfChart series={fcfSeries} companyFcf={single(null)} />);
    expect(screen.queryByRole("tab")).toBeNull();
    rerender(<FcfChart series={fcfSeries} companyFcf={single(0)} />);
    fireEvent.click(screen.getByRole("tab", { name: "会社開示FCF" }));
    expect(screen.getByRole("img").querySelector("rect title")).toHaveTextContent("2025年度 0百万円");
    expect(screen.getByRole("img").querySelector("title")).toHaveTextContent("通期実績（2025年度）");
    fireEvent.click(screen.getByText("会社開示の値・定義と出典"));
    expect(screen.getByRole("table")).toHaveTextContent("2025年度0百万円");
  });

  it("楽天の調整後FCFを推定せず、確認した資料を開ける", () => {
    const { fcfSeries: series, fcfMovingAveragePoints, companyFcf } =
      companyPageEntries.find((entry) => entry.slug === "rakuten")!.earnings;
    render(<FcfChart series={series} movingAveragePoints={fcfMovingAveragePoints} companyFcf={companyFcf} />);
    expect(screen.getAllByRole("tab").map((tab) => tab.textContent)).toEqual(["四半期", "4期MA"]);
    const info = screen.getByText("会社開示FCFについて");
    expect(info.closest("details")?.open).toBe(false);
    fireEvent.click(info);
    expect(screen.getByText(/会社公表の調整後FCF実績を確認できませんでした/)).toBeVisible();
    expect(screen.getByRole("link")).toHaveAttribute("href", companyFcf.source.url);
  });
});
