import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import {
  formatCompactTick,
  formatTick,
  getQuarterlyAxisScale,
  QuarterlyChart,
} from "@/components/metric-chart/quarterly-chart";
import {
  nttQuarterlyMovingAverageSeries,
  nttQuarterlySeries,
} from "@/lib/data/companies/ntt-quarterly";
import { QUARTER_FIXTURES, QUARTER_LABELS } from "../fixtures/quarterly";
import { companyPageEntries } from "@/lib/data/companies/company-registry";

const revenue = nttQuarterlySeries[0]!;
const scaledMovingAverage = nttQuarterlyMovingAverageSeries.find(
  ({ key }) => key === "operatingRevenue",
)!.points.map((point) => ({
  ...point,
  value: point.value === null ? null : point.value * 0.5,
}));

function ticksOf(container: HTMLElement) {
  return Array.from(container.querySelectorAll("svg text")).map(
    (text) => text.textContent ?? "",
  );
}

describe("getQuarterlyAxisScale", () => {
  it("10値の最小値・最大値から4〜6本のnice step目盛りを導出する", () => {
    const values = QUARTER_FIXTURES.operatingRevenue;
    const scale = getQuarterlyAxisScale(values);
    expect(scale.lowerBound).toBe(0);
    expect(scale.upperBound).toBeGreaterThanOrEqual(Math.max(...values));
    expect(scale.ticks.length).toBeGreaterThanOrEqual(4);
    expect(scale.ticks.length).toBeLessThanOrEqual(6);
    const factors = [1, 2, 2.5, 5];
    const magnitude = 10 ** Math.floor(Math.log10(scale.step));
    expect(factors).toContain(Number((scale.step / magnitude).toFixed(6)));
    expect(scale.ticks[0]).toBe(scale.lowerBound);
    expect(scale.ticks.at(-1)).toBe(scale.upperBound);
  });

  it("負値がある場合は0より下に領域を広げ、値を丸めない", () => {
    const scale = getQuarterlyAxisScale([0, -123, 4_200, 3_100]);
    expect(scale.lowerBound).toBeLessThan(0);
    expect(scale.ticks).toContain(0);
    expect(scale.ticks.some((tick) => tick < 0)).toBe(true);
    expect(scale.upperBound).toBeGreaterThanOrEqual(4_200);
  });

  it("全値が0でも失敗しない", () => {
    expect(getQuarterlyAxisScale([0, 0]).ticks).toEqual([0, 1, 2, 3, 4]);
  });

  it("不正な値はfail fastする", () => {
    expect(() => getQuarterlyAxisScale([Number.NaN])).toThrow();
  });
});

describe("QuarterlyChart", () => {
  it("指標ごとに10本のバーを時系列順で描画する", () => {
    const { container } = render(<QuarterlyChart series={revenue} />);
    const rects = container.querySelectorAll("svg rect");
    expect(rects).toHaveLength(10);
    const x = Array.from(rects, (rect) => Number(rect.getAttribute("x")));
    expect(x).toEqual([...x].sort((a, b) => a - b));
    expect(x[1]! - x[0]!).toBeCloseTo(x[2]! - x[1]!, 6);
    expect(x[4]! - x[3]!).toBeGreaterThan(x[1]! - x[0]!);
    expect(x[8]! - x[7]!).toBeGreaterThan(x[1]! - x[0]!);
  });

  it("年度見出しと最終期を軸と説明で示し、重複注記を表示しない", () => {
    const { container } = render(<QuarterlyChart series={revenue} />);
    const texts = ticksOf(container);
    for (const label of ["2024年度", "2025年度", "2026年度"]) {
      expect(texts.filter((text) => text === label)).toHaveLength(1);
    }
    expect(texts).toContain("Q2");
    expect(texts.join(" ")).not.toContain("2026年度はQ2まで公表済み");
    expect(container.querySelector("svg desc")?.textContent).toContain("2026年度はQ2まで公表済み");
  });

  it("x軸に年度と四半期の2段ラベルがあり、色以外でも判別できる", () => {
    const { container } = render(<QuarterlyChart series={revenue} />);
    const texts = ticksOf(container);
    for (const year of ["2024", "2025", "2026"]) {
      expect(texts).toContain(year);
    }
    for (const quarter of ["Q1", "Q2", "Q3", "Q4"]) {
      expect(texts.filter((text) => text === quarter).length).toBeGreaterThanOrEqual(2);
    }
  });

  it("狭幅用のx軸ラベルは2桁年の24Q1形式で10本分そろう", () => {
    const { container } = render(<QuarterlyChart series={revenue} />);
    const texts = ticksOf(container);
    const shortLabels = texts.filter((text) => /^\d{2}Q[1-4]$/.test(text));
    expect(shortLabels).toEqual([
      "24Q1",
      "24Q2",
      "24Q3",
      "24Q4",
      "25Q1",
      "25Q2",
      "25Q3",
      "25Q4",
      "26Q1",
      "26Q2",
    ]);
    expect(texts).not.toContain("2024Q1");
  });

  it("年内は同色、相対順（最古・中間・最新）で段階的に異なるクラスを使う", () => {
    const { container } = render(<QuarterlyChart series={revenue} />);
    const classes = Array.from(container.querySelectorAll("svg rect")).map(
      (rect) => rect.getAttribute("class") ?? "",
    );
    expect(classes.slice(0, 4).every((className) => className.includes("barOldest"))).toBe(true);
    expect(classes.slice(4, 8).every((className) => className.includes("barMiddle"))).toBe(true);
    expect(classes.slice(8).every((className) => className.includes("barLatest"))).toBe(true);
    expect(new Set(classes).size).toBe(3);
  });

  it("狭幅用のy軸目盛りは兆・億のコンパクト表記で描画する", () => {
    const { container: revenueContainer } = render(<QuarterlyChart series={revenue} />);
    const revenueTexts = ticksOf(revenueContainer);
    for (const tick of ["0", "1兆", "2兆", "3兆", "4兆"]) {
      expect(revenueTexts).toContain(tick);
    }

    const { container: incomeContainer } = render(
      <QuarterlyChart series={nttQuarterlySeries[1]!} />,
    );
    const incomeTexts = ticksOf(incomeContainer);
    for (const tick of ["0", "2,000億", "4,000億", "6,000億"]) {
      expect(incomeTexts).toContain(tick);
    }
  });

  it("y軸の目盛り・グリッド・0ベースライン・単位を描画する", () => {
    const { container } = render(<QuarterlyChart series={revenue} />);
    const texts = ticksOf(container);
    for (const tick of ["0", "1,000,000", "2,000,000", "3,000,000", "4,000,000"]) {
      expect(texts).toContain(tick);
    }
    expect(texts).toContain("（百万円）");
    const scale = getQuarterlyAxisScale(QUARTER_FIXTURES.operatingRevenue);
    const lines = container.querySelectorAll("svg line");
    expect(lines).toHaveLength(scale.ticks.length + 2);
    expect(
      Array.from(lines).filter((line) => (line.getAttribute("class") ?? "").includes("baseline")),
    ).toHaveLength(1);
  });

  it("3指標が独立スケールで、値の小さい指標は小さい上限になる", () => {
    const { container: revenueContainer } = render(<QuarterlyChart series={revenue} />);
    const { container: incomeContainer } = render(
      <QuarterlyChart series={nttQuarterlySeries[1]!} />,
    );
    const revenueTicks = getQuarterlyAxisScale(QUARTER_FIXTURES.operatingRevenue).ticks.at(-1);
    const incomeTicks = getQuarterlyAxisScale(QUARTER_FIXTURES.operatingIncome).ticks.at(-1);
    expect(revenueTicks).toBeGreaterThan(incomeTicks!);
    expect(ticksOf(revenueContainer)).toContain("4,000,000");
    expect(ticksOf(incomeContainer)).not.toContain("4,000,000");
  });

  it("負値を0に丸めず0より下のバーと目盛りを描画する", () => {
    const values = [...QUARTER_FIXTURES.operatingIncome] as number[];
    values[1] = -5;
    const negativeSeries = {
      ...revenue,
      points: revenue.points.map((point, index) => ({ ...point, value: values[index]! })),
    };
    const { container } = render(<QuarterlyChart series={negativeSeries} />);
    const rect = container.querySelectorAll("svg rect")[1]!;
    expect(Number(rect.getAttribute("height"))).toBeGreaterThan(0);
    const texts = ticksOf(container);
    expect(texts.some((text) => text.startsWith("-"))).toBe(true);
  });

  it("SVGのtitle/descと隠し表に10四半期分の値・単位が含まれ、出典URLは含まれない", () => {
    const { container } = render(<QuarterlyChart series={revenue} />);
    const svg = container.querySelector("svg")!;
    expect(svg).toHaveAttribute("role", "img");
    expect(svg.querySelector("title")?.textContent).toContain("営業収益");
    const desc = svg.querySelector("desc")?.textContent ?? "";
    for (const [index, label] of QUARTER_LABELS.entries()) {
      const value = new Intl.NumberFormat("ja-JP").format(QUARTER_FIXTURES.operatingRevenue[index]!);
      expect(desc).toContain(`${label}: ${value}百万円`);
    }
    expect(desc).not.toContain("https://");
    expect(desc).not.toContain("決算短信");
    expect(desc).not.toContain("2026-11-26");
    expect(desc).toContain("2026年度はQ2まで公表済み");

    const table = screen.getByRole("table", { name: /営業収益/ });
    expect(within(table).getAllByRole("row")).toHaveLength(12);
    expect(within(table).getAllByText(/百万円/).length).toBeGreaterThan(10);
    const footer = table.querySelector("tfoot")?.textContent ?? "";
    expect(footer).toContain("単位: 百万円");
    expect(footer).not.toContain("https://");
    expect(footer).not.toContain("決算短信");
    expect(footer).not.toContain("2026-11-26");
  });

  it("グラフの横スクロール領域は名前付きでキーボード到達でき、10本の棒を保つ", () => {
    const { container } = render(<QuarterlyChart series={revenue} />);
    const region = screen.getByRole("region", {
      name: "営業収益のグラフ",
    });

    expect(region).toHaveAttribute("tabindex", "0");
    expect(region.getAttribute("aria-describedby")).toBe(
      screen.getByText("グラフは横にスクロールできます").getAttribute("id"),
    );
    expect(screen.getByText("グラフは横にスクロールできます")).toBeInTheDocument();
    expect(within(region).getByRole("img", { name: /営業収益/ })).toBeInTheDocument();
    expect(region.querySelector("svg")?.getAttribute("viewBox")).toMatch(/^0 0 720 /);
    expect(container.querySelectorAll("svg rect")).toHaveLength(10);
    expect(screen.getByRole("table", { name: /営業収益/ }).querySelectorAll("tbody tr"))
      .toHaveLength(10);
  });

  it("SVGグラフを指標名と期間を含む単一のアクセッシブルネームで特定できる", () => {
    render(<QuarterlyChart series={revenue} />);

    expect(
      screen.getByRole("img", {
        name: "営業収益の2024年度Q1〜2026年度Q2四半期別推移",
      }),
    ).toBeInTheDocument();
  });

  it("タイトルとSVG説明に指標名・期間・単位・算出方法を含み、表示キャプションを重ねない", () => {
    const { container } = render(<QuarterlyChart series={revenue} />);
    expect(container.querySelector("figcaption")).toBeNull();
    expect(container.querySelector("svg title")?.textContent).toContain("営業収益");
    const description = container.querySelector("svg desc")?.textContent ?? "";
    expect(description).toContain("単位: 百万円");
    expect(description).toContain("累計値の差し引き");
  });

  it("4期移動平均タブは表示値を切り替え、別チャートの選択状態と独立する", () => {
    const revenueMovingAverage = nttQuarterlyMovingAverageSeries.find(
      ({ key }) => key === "operatingRevenue",
    )!.points;
    const incomeMovingAverage = nttQuarterlyMovingAverageSeries.find(
      ({ key }) => key === "operatingIncome",
    )!.points;
    render(
      <>
        <QuarterlyChart series={revenue} movingAveragePoints={revenueMovingAverage} />
        <QuarterlyChart
          series={nttQuarterlySeries[1]!}
          movingAveragePoints={incomeMovingAverage}
        />
      </>,
    );

    const tabs = screen.getAllByRole("tab", { name: "4期MA" });
    fireEvent.click(tabs[0]!);
    expect(tabs[0]).toHaveAttribute("aria-selected", "true");
    expect(tabs[1]).toHaveAttribute("aria-selected", "false");
    expect(screen.getAllByRole("table", { name: /4期移動平均/ })).toHaveLength(1);
    const revenueTable = screen.getByRole("table", { name: /営業収益の4期移動平均/ });
    expect(revenueTable).toHaveTextContent("3,375,879.75");
    expect(revenueTable).toHaveTextContent("3,426,181.75");
    fireEvent.click(screen.getAllByRole("tab", { name: "四半期" })[0]!);
    expect(tabs[0]).toHaveAttribute("aria-selected", "false");
    expect(screen.getByRole("table", { name: /営業収益の四半期別業績/ })).toBeInTheDocument();
  });

  it("縦軸が変わると旧軸保持後に棒が新しい尺度へ補間される", () => {
    vi.stubGlobal("matchMedia", () => ({ matches: false }));
    vi.useFakeTimers();
    try {
      const { container } = render(
        <QuarterlyChart series={revenue} movingAveragePoints={scaledMovingAverage} />,
      );
      const svg = container.querySelector("svg")!;
      const height = () => Number(svg.querySelector("rect[class*='bar']")!.getAttribute("height"));
      const initialHeight = height();
      const targetUpper = getQuarterlyAxisScale(scaledMovingAverage.flatMap((point) =>
        point.value === null ? [] : [point.value],
      )).upperBound;
      const sourceUpper = getQuarterlyAxisScale(
        revenue.points.flatMap((point) => point.value === null ? [] : [point.value]),
      ).upperBound;
      expect(targetUpper).not.toBe(sourceUpper);
      fireEvent.click(screen.getByRole("tab", { name: "4期MA" }));
      const immediateHeight = height();
      expect(immediateHeight).toBeLessThan(initialHeight);
      act(() => vi.advanceTimersByTime(120));
      expect(height()).toBe(immediateHeight);

      act(() => vi.advanceTimersByTime(130));
      const intermediateHeight = height();
      expect(intermediateHeight).toBeGreaterThan(immediateHeight);

      act(() => vi.advanceTimersByTime(250));
      const finalHeight = height();
      expect(finalHeight).toBeGreaterThan(intermediateHeight);

      fireEvent.click(screen.getByRole("tab", { name: "四半期" }));
      act(() => vi.advanceTimersByTime(600));
      expect(height()).toBeCloseTo(initialHeight, 5);
    } finally {
      vi.useRealTimers();
      vi.unstubAllGlobals();
    }
  });

  it("軸補間中に別タブを選ぶと最後の選択に向かう", () => {
    vi.stubGlobal("matchMedia", () => ({ matches: false }));
    vi.useFakeTimers();
    try {
      const { container } = render(
        <QuarterlyChart series={revenue} movingAveragePoints={scaledMovingAverage} />,
      );
      const svg = container.querySelector("svg")!;
      const height = () => Number(svg.querySelector("rect[class*='bar']")!.getAttribute("height"));
      const initialHeight = height();
      fireEvent.click(screen.getByRole("tab", { name: "4期MA" }));
      act(() => vi.advanceTimersByTime(250));
      fireEvent.click(screen.getByRole("tab", { name: "四半期" }));
      act(() => vi.advanceTimersByTime(600));
      expect(height()).toBeCloseTo(initialHeight, 5);
    } finally {
      vi.useRealTimers();
      vi.unstubAllGlobals();
    }
  });

  it("モーション軽減設定では縦軸を即時に更新する", () => {
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    vi.useFakeTimers();
    try {
      const { container } = render(
        <QuarterlyChart series={revenue} movingAveragePoints={scaledMovingAverage} />,
      );
      const svg = container.querySelector("svg")!;
      const height = () => Number(svg.querySelector("rect[class*='bar']")!.getAttribute("height"));
      const firstMovingAverageValue = scaledMovingAverage.find((point) => point.value !== null)!.value!;
      const expectedHeight = 176 * firstMovingAverageValue / getQuarterlyAxisScale(
        scaledMovingAverage.flatMap((point) => point.value === null ? [] : [point.value]),
      ).upperBound;
      fireEvent.click(screen.getByRole("tab", { name: "4期MA" }));
      expect(height()).toBeCloseTo(expectedHeight, 5);
    } finally {
      vi.useRealTimers();
      vi.unstubAllGlobals();
    }
  });

  it("目盛り数値は桁区切りで表示される", () => {
    expect(formatTick(0)).toBe("0");
    expect(formatTick(2_000_000)).toBe("2,000,000");
  });

  it("狭幅用目盛りは百万円を兆・億に換算して短く表示する", () => {
    expect(formatCompactTick(0)).toBe("0");
    expect(formatCompactTick(1_000_000)).toBe("1兆");
    expect(formatCompactTick(4_000_000)).toBe("4兆");
    expect(formatCompactTick(200_000)).toBe("2,000億");
    expect(formatCompactTick(600_000)).toBe("6,000億");
    expect(formatCompactTick(-5)).toBe("-0.05億");
  });
});

describe("事業概要注釈", () => {
  it("初期は閉じ、開くと事業内容・構成企業・対象期・出典が読め、4期MA切替でも開いたまま", () => {
    const hitachi = companyPageEntries.find((entry) => entry.slug === "hitachi")!;
    const series = hitachi.earnings.segmentQuarterlySeries!.find(
      (item) => item.key === "hitachi-segment-connective",
    )!;
    const moving = hitachi.earnings.segmentQuarterlyMovingAverageSeries!.find(
      (item) => item.key === series.key,
    )!.points;
    const { container } = render(
      <QuarterlyChart series={series} movingAveragePoints={moving} includeMethodology={false} />,
    );
    const summary = screen.getByText("事業内容・主な構成企業");
    const details = summary.closest("details")!;
    expect(details.open).toBe(false);
    fireEvent.click(summary);
    expect(details.open).toBe(true);
    expect(within(details).getByText(/半導体製造装置/)).toBeTruthy();
    expect(within(details).getByText(/株式会社日立ハイテク/)).toBeTruthy();
    expect(within(details).getByText(/2026年度 第2四半期（中間期累計）時点/)).toBeTruthy();
    expect(within(details).getAllByRole("link").length).toBeGreaterThanOrEqual(1);
    fireEvent.click(screen.getByRole("tab", { name: "4期MA" }));
    expect(details.open).toBe(true);
    expect(within(details).getByText(/株式会社日立ハイテク/)).toBeTruthy();
    fireEvent.click(summary);
    expect(details.open).toBe(false);
    expect(container.querySelectorAll("details")).toHaveLength(1);
  });

  it("事業概要のない系列には注釈を出さない", () => {
    render(<QuarterlyChart series={revenue} movingAveragePoints={scaledMovingAverage} />);
    expect(screen.queryByText("事業内容・主な構成企業")).toBeNull();
  });
});

it("初めから画面内にあるグラフは再生待ちにせず、画面外のグラフだけ進入時に動かす", () => {
  const observers: IntersectionObserverCallback[] = [];
  vi.stubGlobal("IntersectionObserver", class {
    constructor(callback: IntersectionObserverCallback) { observers.push(callback); }
    observe() {}
    disconnect() {}
  });
  try {
    const { container } = render(<><QuarterlyChart series={revenue} /><QuarterlyChart series={revenue} /></>);
    const [visible, below] = container.querySelectorAll("svg");
    const notify = (i: number, isIntersecting: boolean) =>
      observers[i]([{ isIntersecting } as IntersectionObserverEntry], {} as IntersectionObserver);
    notify(0, true);
    notify(1, false);
    expect(visible).not.toHaveAttribute("data-chart-visible");
    expect(below).not.toHaveAttribute("data-chart-visible");
    notify(1, true);
    expect(below).toHaveAttribute("data-chart-visible", "true");
  } finally {
    vi.unstubAllGlobals();
  }
});
