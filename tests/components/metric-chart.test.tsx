import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { MetricChart } from "@/components/metric-chart/metric-chart";
import { getComparisonMetrics } from "@/lib/data/schema";
import { nttEarningsSummary } from "@/lib/data/companies/ntt";

const revenue = getComparisonMetrics(nttEarningsSummary)[0];

describe("MetricChart", () => {
  it("指標名を h3 で描画し、装飾 SVG は読み上げない", () => {
    const { container } = render(<MetricChart metric={revenue} />);

    expect(
      screen.getByRole("heading", { name: "営業収益", level: 3 }),
    ).toBeInTheDocument();
    const svg = container.querySelector("svg");
    expect(svg).toHaveAttribute("aria-hidden", "true");
    expect(svg?.querySelectorAll("rect")).toHaveLength(2);
    expect(svg?.querySelector("text")).toBeNull();
  });

  it("数値と前年比を HTML テキストで読み上げ可能にする", () => {
    render(<MetricChart metric={revenue} />);

    expect(screen.getByText("6,772,713百万円")).toBeInTheDocument();
    expect(screen.getByText("7,362,154百万円")).toBeInTheDocument();
    expect(screen.getByText("+8.7%")).toBeInTheDocument();
    expect(screen.getByText("前年同期")).toBeInTheDocument();
    expect(screen.getByText("当期")).toBeInTheDocument();
  });

  it("減少した指標も短信の前年比をそのまま表示する", () => {
    const income = getComparisonMetrics(nttEarningsSummary)[1];
    render(<MetricChart metric={income} />);

    expect(screen.getByText("945,029百万円")).toBeInTheDocument();
    expect(screen.getByText("830,073百万円")).toBeInTheDocument();
    expect(screen.getByText("-12.2%")).toBeInTheDocument();
  });
});
