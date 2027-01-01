import { render, screen, within } from "@testing-library/react";
import { expect, it } from "vitest";
import { RevenueTrend } from "@/app/revenue-trend";
import { EarningsSnapshot } from "@/components/earnings-summary/earnings-snapshot";
import { formatMetricValue, YearChange } from "@/components/earnings-summary/metric-value";
import { PageFrame } from "@/components/page-frame";
import { companyPageEntries } from "@/lib/data/companies/company-registry";

it.each(["home", "company", "compare"] as const)("共通ナビの現在地と移動先を示す（%s）", (page) => {
  render(<PageFrame page={page} className="">本文</PageFrame>);
  const nav = screen.getByRole("navigation", { name: "ページ移動" });
  const current = nav.querySelectorAll("[aria-current]");
  expect(current).toHaveLength(1);
  expect(current[0]).toHaveAttribute("href", page === "compare" ? "/compare" : "/");
  expect(current[0]).toHaveAttribute("aria-current", page === "company" ? "location" : "page");
  expect(within(nav).getByRole("link", { name: "企業一覧" })).toHaveAttribute("href", "/");
  expect(within(nav).getByRole("link", { name: /企業比較/ })).toHaveAttribute("href", "/compare");
});

it("サマリーから対応する四半期グラフだけに移動できる", () => {
  render(<EarningsSnapshot summary={companyPageEntries[0].summary} chartKeys={["operatingIncome"]} />);
  expect(screen.getByRole("link", { name: "営業利益の業績グラフへ" })).toHaveAttribute("href", "#operatingIncome-chart");
  expect(screen.getAllByRole("link")).toHaveLength(1);
  expect(screen.getByText("営業収益")).toBeInTheDocument();
});

it("4期MAに欠損があれば折れ線を補間せず、横ばいなら水平に描く", () => {
  const point = companyPageEntries[0].earnings.quarterlyMovingAverageSeries[0].points[0];
  const { rerender } = render(<RevenueTrend slug="ntt" points={[point, { ...point, value: null }, point]} />);
  expect(screen.queryByRole("img")).toBeNull();
  expect(screen.getByText("—")).toBeInTheDocument();
  rerender(<RevenueTrend slug="unknown" points={[point, point]} />);
  expect(screen.getByRole("img").querySelector("polyline")).toHaveAttribute("points", "4,22 124,22");
});

it("欠損・ゼロ・円単位を区別して表示する", () => {
  expect(formatMetricValue({ value: null, unit: "百万円" })).toBe("—");
  expect(formatMetricValue({ value: 0, unit: "百万円" })).toBe("0億円");
  expect(formatMetricValue({ value: 12, unit: "円" })).toBe("12円");
  render(<YearChange metric={{ value: 1, unit: "百万円", yoyPercent: 0 }} />);
  expect(screen.getByText("± 0.0%")).toBeInTheDocument();
});


it("サマリーは営業利益と調整後営業利益が両方あっても帰属利益を落とさない", () => {
  const base = companyPageEntries[0].summary;
  const metric = (key: string, label: string, value: number) => ({
    key, label, value, previousValue: value, yoyPercent: 0,
    unit: "百万円" as const, sourceUrl: "https://example.com/report.pdf", retrievedAt: "2026-12-30",
  });
  render(<EarningsSnapshot chartKeys={[]} summary={{
    ...base,
    metrics: [
      metric("operatingRevenue", "売上収益", 100),
      metric("operatingIncome", "営業利益", 10),
      metric("adjustedOperatingIncome", "調整後営業利益", 12),
      metric("netIncomeAttributableToOwners", "親会社帰属利益", 8),
    ],
  }} />);
  expect(screen.getByText("売上収益")).toBeInTheDocument();
  expect(screen.getByText("営業利益")).toBeInTheDocument();
  expect(screen.queryByText("調整後営業利益")).toBeNull();
  expect(screen.getByText("親会社帰属利益")).toBeInTheDocument();
});

it("増減率なしと明示された金額だけ前年同期との差額を出し、ゼロや損失も扱う", () => {
  const metric = { value: 0, previousValue: 100, unit: "百万円" as const, yoyPercent: null };
  const { rerender } = render(<YearChange metric={metric} />);
  expect(screen.getByText("↓ 1億円")).toBeInTheDocument();
  rerender(<YearChange metric={{ ...metric, previousValue: 0 }} />);
  expect(screen.getByText("± 0億円")).toBeInTheDocument();
  rerender(<YearChange metric={{ ...metric, previousValue: null }} />);
  expect(screen.getByText("—")).toBeInTheDocument();
  rerender(<YearChange metric={{ ...metric, yoyPercent: undefined }} />);
  expect(screen.getByText("—")).toBeInTheDocument();
});
