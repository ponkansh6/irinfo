import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { FcfChart } from "@/components/metric-chart/fcf-chart";
import { getFreeCashFlowSeries } from "@/lib/data/companies/ntt-quarterly";

const fcfSeries = getFreeCashFlowSeries();

describe("FcfChart", () => {
  it("4. 棒が四半期ごとに2本（営業CF・投資CF）描かれる（計20本）", () => {
    const { container } = render(<FcfChart series={fcfSeries} />);
    const rects = Array.from(container.querySelectorAll("svg rect")).filter((rect) =>
      (rect.getAttribute("class") ?? "").includes("bar"),
    );
    expect(rects).toHaveLength(20);
  });

  it("5. 営業CF・投資CFの棒が符号に応じてゼロ線の上下に描かれる", () => {
    const { container } = render(<FcfChart series={fcfSeries} />);
    const rects = Array.from(container.querySelectorAll("svg rect")).filter((rect) =>
      (rect.getAttribute("class") ?? "").includes("bar"),
    );
    expect(rects).toHaveLength(20);
    const lines = container.querySelectorAll("svg line");
    const baseline = Array.from(lines).find((line) =>
      (line.getAttribute("class") ?? "").includes("baseline"),
    );
    expect(baseline).not.toBeUndefined();
    const zeroY = Number(baseline?.getAttribute("y1"));

    fcfSeries.points.forEach((point, index) => {
      const opRect = rects[index * 2]!;
      const invRect = rects[index * 2 + 1]!;

      const opY = Number(opRect.getAttribute("y"));
      const opHeight = Number(opRect.getAttribute("height"));
      if (point.operatingCashFlow > 0) {
        expect(opY + opHeight).toBeLessThanOrEqual(zeroY + 1);
      } else if (point.operatingCashFlow < 0) {
        expect(opY).toBeGreaterThanOrEqual(zeroY - 1);
      }

      const invY = Number(invRect.getAttribute("y"));
      const invHeight = Number(invRect.getAttribute("height"));
      if (point.investingCashFlow > 0) {
        expect(invY + invHeight).toBeLessThanOrEqual(zeroY + 1);
      } else if (point.investingCashFlow < 0) {
        expect(invY).toBeGreaterThanOrEqual(zeroY - 1);
      }
    });
  });

  it("6. 凡例に 営業CF／投資CF／FCF が表示される", () => {
    const { container } = render(<FcfChart series={fcfSeries} />);
    const textContent = container.textContent ?? "";
    expect(textContent).toContain("営業CF");
    expect(textContent).toContain("投資CF");
    expect(textContent).toContain("FCF");
  });

  it("7. FCF折れ線が10点を維持する", () => {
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

  it("8. キャプション／注記に、FCF が設備投資のみを差し引く旨と投資CFとの関係が明記される", () => {
    const { container } = render(<FcfChart series={fcfSeries} />);
    const caption = container.querySelector("figcaption");
    const text = caption?.textContent ?? "";
    expect(text).toContain("設備投資");
    expect(text).toContain("一致しません");
  });

  it("9. aria-label またはグラフ領域の要約に FCF の要約が含まれる", () => {
    render(<FcfChart series={fcfSeries} />);
    const region = screen.getByRole("region", { name: /フリーキャッシュフロー/ });
    expect(region).toBeInTheDocument();
    const svg = screen.getByRole("img", { name: /フリーキャッシュフロー/ });
    expect(svg).toBeInTheDocument();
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
});
