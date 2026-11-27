import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { FcfChart } from "@/components/metric-chart/fcf-chart";
import { getFreeCashFlowSeries } from "@/lib/data/companies/ntt-quarterly";

const fcfSeries = getFreeCashFlowSeries();

describe("FcfChart", () => {
  it("5. 正の棒はゼロ線より上、負の棒はゼロ線より下に描かれる", () => {
    const { container } = render(<FcfChart series={fcfSeries} />);
    const rects = container.querySelectorAll("svg rect");
    expect(rects).toHaveLength(10);
    const lines = container.querySelectorAll("svg line");
    const baseline = Array.from(lines).find((line) =>
      (line.getAttribute("class") ?? "").includes("baseline"),
    );
    expect(baseline).not.toBeUndefined();
    const zeroY = Number(baseline?.getAttribute("y1"));

    fcfSeries.points.forEach((point, index) => {
      const rect = rects[index]!;
      const y = Number(rect.getAttribute("y"));
      const height = Number(rect.getAttribute("height"));
      if (point.value > 0) {
        expect(y + height).toBeLessThanOrEqual(zeroY + 1);
      } else if (point.value < 0) {
        expect(y).toBeGreaterThanOrEqual(zeroY - 1);
      }
    });
  });

  it("6. 折れ線パスが10点を含む", () => {
    const { container } = render(<FcfChart series={fcfSeries} />);
    const polyline = container.querySelector("svg polyline");
    const points = container.querySelectorAll("svg circle");
    
    if (polyline) {
      const pointsAttr = polyline.getAttribute("points") ?? "";
      const pointPairs = pointsAttr.trim().split(/\s+/);
      expect(pointPairs).toHaveLength(10);
    } else {
      expect(points).toHaveLength(10);
    }
  });

  it("7. ゼロ線が描かれる", () => {
    const { container } = render(<FcfChart series={fcfSeries} />);
    const lines = container.querySelectorAll("svg line");
    const baseline = Array.from(lines).find((line) =>
      (line.getAttribute("class") ?? "").includes("baseline"),
    );
    expect(baseline).toBeInTheDocument();
  });

  it("8. 期間ラベルと年度グループが表示される", () => {
    const { container } = render(<FcfChart series={fcfSeries} />);
    const textContent = container.textContent ?? "";
    expect(textContent).toContain("2024年度");
    expect(textContent).toContain("2025年度");
    expect(textContent).toContain("2026年度");
    expect(textContent).toContain("Q1");
    expect(textContent).toContain("Q2");
  });

  it("9. aria-label またはグラフ領域の要約に FCF の要約が含まれる", () => {
    render(<FcfChart series={fcfSeries} />);
    const region = screen.getByRole("region", { name: /フリーキャッシュフロー/ });
    expect(region).toBeInTheDocument();
    const svg = screen.getByRole("img", { name: /フリーキャッシュフロー/ });
    expect(svg).toBeInTheDocument();
  });
});
