import { render, screen, fireEvent } from "@testing-library/react";
import { it, expect, vi } from "vitest";
import Compare from "@/app/compare/page";
import Panel from "@/app/compare/panel";
import { comparison } from "@/lib/data/ma-comparison";

it("clears and restores the comparison", () => {
  render(<Compare />);
  expect(screen.getByRole("img")).toBeInTheDocument();
  fireEvent.click(screen.getByText("全解除"));
  expect(screen.queryByRole("img")).toBeNull();
  fireEvent.click(screen.getByText("初期表示に戻す"));
  expect(screen.getByRole("img")).toBeInTheDocument();
});
it("keeps the same series color, links to each graph and labels sources by company", () => {
  render(<Compare />);
  const link = () =>
    screen.getByRole("link", { name: /楽天グループ株式会社 · 売上収益/ });
  const before = link().style.color;
  fireEvent.click(
    screen.getByRole("button", { name: /NTT株式会社営業収益を外す/ }),
  );
  expect(link().style.color).toBe(before);
  expect(link()).toHaveAttribute(
    "href",
    "/companies/rakuten#operatingRevenue-chart",
  );
  fireEvent.click(screen.getByText("出典"));
  expect(
    screen.getAllByRole("link", { name: /KDDI株式会社.*決算短信/ }).length,
  ).toBeGreaterThan(0);
});
it("distinguishes 13 lines and expands the time axis with a zero baseline", () => {
  const template = comparison().find((r) => r.base !== null)!;
  const rows = Array.from({ length: 13 }, (_, i) => ({
    ...template,
    id: String(i),
    name: "企業" + i,
    points: Array.from({ length: 25 }, (_, k) => ({
      index: 100 - 5 * k,
      value: 100 - 5 * k,
    })),
  }));
  render(<Panel rows={rows} />);
  fireEvent.click(screen.getByText("比較項目を選ぶ"));
  fireEvent.click(screen.getByText("表示中の企業をすべて追加"));
  const svg = screen.getByRole("img");

  expect(
    Array.from(svg.querySelectorAll("text")).some((t) => t.textContent === "0"),
  ).toBe(true);
  expect(Number(svg.getAttribute("viewBox")!.split(" ")[2])).toBeGreaterThan(
    1500,
  );
  const styles = Array.from(svg.querySelectorAll("path[stroke]")).map((p) =>
    [
      p.getAttribute("stroke"),
      p.getAttribute("stroke-dasharray"),
      p.parentElement?.querySelector("path:not([stroke])")?.getAttribute("d"),
    ].join(":"),
  );
  expect(new Set(styles).size).toBe(13);
});
it("searches, adds a second metric and updates the selected quarter", () => {
  render(<Compare />);
  fireEvent.click(screen.getByText("比較項目を選ぶ"));
  fireEvent.change(screen.getByLabelText("指標"), {
    target: { value: "営業CF" },
  });
  fireEvent.change(screen.getByLabelText("企業名・証券コード"), {
    target: { value: "9433" },
  });
  fireEvent.click(screen.getByRole("checkbox"));
  fireEvent.change(screen.getByLabelText("参照期"), { target: { value: "0" } });
  expect(
    screen.getByRole("link", { name: /KDDI株式会社 · 営業CF/ }),
  ).toHaveAttribute("href", "/companies/kddi#free-cash-flow-chart");
  expect(screen.getByRole("img")).toHaveAccessibleName(/営業収益.*営業CF/);
  expect(screen.getAllByText("0.0%")).toHaveLength(5);
});

it("fits the mobile chart and synchronizes tapped quarters with the cards", () => {
  vi.stubGlobal("matchMedia", () => ({
    matches: true,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
  try {
    render(<Compare />);
    const chart = screen.getByRole("img");
    expect(chart.style.minWidth).toBe("");
    expect(
      screen.getByRole("button", { name: "比較項目を選ぶ（4）" }),
    ).toBeVisible();
    expect(screen.getByRole("link", { name: /NTT · 営業収益/ })).toBeVisible();
    fireEvent.click(chart.querySelector("rect")!);
    expect(screen.getByLabelText("参照期")).toHaveValue("0");
    expect(screen.getAllByText("0.0%")).toHaveLength(4);
  } finally {
    vi.unstubAllGlobals();
  }
});
