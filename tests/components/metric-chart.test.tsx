import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { MetricChart } from "@/components/metric-chart/metric-chart";
import { getComparisonSeries } from "@/lib/data/schema";
import {
  nttEarningsSummary,
  nttFy2024InterimData,
} from "@/lib/data/companies/ntt";

const revenue = getComparisonSeries(nttEarningsSummary, nttFy2024InterimData)[0];

describe("MetricChart", () => {
  it("3本の棒を年度順に等間隔で並べ、年度ラベルを添える", () => {
    const { container } = render(<MetricChart series={revenue} />);

    expect(
      screen.getByRole("heading", { name: "営業収益", level: 3 }),
    ).toBeInTheDocument();
    const rects = container.querySelectorAll("svg rect");
    expect(rects).toHaveLength(3);
    const x = Array.from(rects, (rect) => Number(rect.getAttribute("x")));
    expect(x).toEqual([...x].sort((a, b) => a - b));
    expect(x[1] - x[0]).toBeCloseTo(x[2] - x[1], 6);

    const texts = Array.from(container.querySelectorAll("svg text")).map(
      (text) => text.textContent,
    );
    for (const label of ["2024", "2025", "2026"]) {
      expect(texts).toContain(label);
    }
  });

  it("棒は共通スケールで値に比例し、2024→2026の順に高くなる", () => {
    const { container } = render(<MetricChart series={revenue} />);
    const heights = Array.from(container.querySelectorAll("svg rect")).map(
      (rect) => Number(rect.getAttribute("height")),
    );
    expect(heights[0]).toBeGreaterThan(0);
    expect(heights[0]).toBeLessThan(heights[1]);
    expect(heights[1]).toBeLessThan(heights[2]);
    expect(heights[0] / heights[2]).toBeCloseTo(6_590_625 / 7_362_154, 5);
  });

  it("旧数値リストはDOMから削除され、目盛り・グリッド・単位を描画する", () => {
    const { container } = render(<MetricChart series={revenue} />);
    const svg = container.querySelector("svg")!;

    expect(container.querySelector("dl")).toBeNull();
    expect(screen.queryByText("前年同期")).toBeNull();
    expect(screen.queryByText("当期")).toBeNull();
    expect(screen.queryByText("前年同期比")).toBeNull();
    expect(screen.queryByText("+8.7%")).toBeNull();

    const texts = Array.from(svg.querySelectorAll("text")).map(
      (text) => text.textContent,
    );
    for (const tick of ["0", "2,000,000", "4,000,000", "6,000,000", "8,000,000"]) {
      expect(texts).toContain(tick);
    }
    expect(texts).toContain("（百万円）");

    const lines = svg.querySelectorAll("line");
    expect(lines).toHaveLength(5);
    expect(lines[0].getAttribute("class")).toContain("baseline");
    for (const line of Array.from(lines).slice(1)) {
      expect(line.getAttribute("class")).toContain("grid");
    }
  });

  it("SVGのtitle/descと隠し table に3年度分の値・単位・出典を載せる", () => {
    const { container } = render(<MetricChart series={revenue} />);
    const svg = container.querySelector("svg")!;

    expect(svg).toHaveAttribute("role", "img");
    expect(svg.querySelector("title")?.textContent).toContain("営業収益");
    const desc = svg.querySelector("desc")?.textContent ?? "";
    for (const text of [
      "2024年度中間期: 6,590,625百万円",
      "2025年度中間期: 6,772,713百万円",
      "2026年度中間期: 7,362,154百万円",
      "https://group.ntt/jp/ir/library/results/2025/pdf/fy2025q2kessan1104.pdf",
      "2026-11-26",
    ]) {
      expect(desc).toContain(text);
    }

    const table = screen.getByRole("table", { name: /営業収益/ });
    for (const text of [
      "2024年度中間期",
      "2025年度中間期",
      "2026年度中間期",
      "6,590,625百万円",
      "6,772,713百万円",
      "7,362,154百万円",
      "単位: 百万円",
    ]) {
      expect(within(table).getByText(text)).toBeInTheDocument();
    }
  });

  it("キャプションに単位・2024の出典・取得日を表示する", () => {
    const { container } = render(<MetricChart series={revenue} />);
    const caption = container.querySelector("figcaption")?.textContent ?? "";
    expect(caption).toContain("単位: 百万円");
    expect(caption).toContain(
      "2025年度 第2四半期（中間期）決算短信〔IFRS〕（連結）",
    );
    expect(caption).toContain("2026-11-26");
    expect(caption).toContain("前年同期欄から転記");
  });
});
