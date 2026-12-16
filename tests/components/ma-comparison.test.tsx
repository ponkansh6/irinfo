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
  fireEvent.click(screen.getByLabelText("現在の比較に追加する"));
  fireEvent.change(screen.getByLabelText("指標"), {
    target: { value: "営業CF" },
  });
  fireEvent.change(screen.getByLabelText("企業名・証券コード"), {
    target: { value: "9433" },
  });
  fireEvent.click(screen.getByRole("checkbox", { name: "KDDI株式会社" }));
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

it("switches the comparison to operating income without a separate add action", () => {
  render(<Compare />);
  fireEvent.click(screen.getByText("比較項目を選ぶ"));
  fireEvent.change(screen.getByLabelText("指標"), {
    target: { value: "営業利益" },
  });
  const chart = screen.getByRole("img");
  expect(chart).toHaveAccessibleName(
    /NTT株式会社営業利益.*KDDI株式会社営業利益.*ソフトバンク株式会社営業利益/,
  );
  expect(chart).not.toHaveAccessibleName(/売上|営業収益/);
  expect(screen.getAllByRole("link", { name: / · 営業利益$/ })).toHaveLength(3);
  expect(screen.getAllByRole("checkbox", { checked: true })).toHaveLength(3);
});

it("restores eligible companies on switching back, excluding manually removed companies", () => {
  render(<Compare />);
  fireEvent.click(screen.getByText("比較項目を選ぶ"));
  fireEvent.click(screen.getByLabelText("KDDI株式会社"));
  const metric = screen.getByLabelText("指標");
  fireEvent.change(metric, { target: { value: "営業利益" } });
  expect(screen.getByRole("img")).not.toHaveAccessibleName(/楽天|KDDI/);
  fireEvent.change(metric, { target: { value: "売上高・営業収益" } });
  expect(screen.getByRole("img")).toHaveAccessibleName(
    /楽天グループ株式会社売上収益/,
  );
  expect(screen.getByRole("img")).not.toHaveAccessibleName(/KDDI/);
});

it("lets a mobile mixed comparison switch to the last added metric", () => {
  vi.stubGlobal("matchMedia", () => ({
    matches: true,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
  try {
    render(<Compare />);
    const dialog = screen.getByRole("dialog", {
      hidden: true,
    }) as HTMLDialogElement;
    dialog.showModal = () => {
      dialog.open = true;
    };
    dialog.close = () => {
      dialog.open = false;
      fireEvent(dialog, new Event("close"));
    };
    const open = () =>
      fireEvent.click(screen.getByRole("button", { name: /比較項目を選ぶ/ }));
    open();
    fireEvent.click(screen.getByLabelText("現在の比較に追加する"));
    fireEvent.change(screen.getByLabelText("指標"), {
      target: { value: "営業利益" },
    });
    fireEvent.click(screen.getByText("表示中の企業をすべて追加"));
    fireEvent.click(screen.getByRole("button", { name: "完了（7）" }));
    open();
    expect(screen.getByLabelText("現在の比較に追加する")).not.toBeChecked();
    fireEvent.click(screen.getByRole("button", { name: "この指標だけを表示" }));
    fireEvent.click(screen.getByRole("button", { name: "完了（3）" }));
    expect(screen.getByRole("img")).not.toHaveAccessibleName(/売上|営業収益/);
    expect(screen.getByRole("link", { name: "NTT · 営業利益" })).toBeVisible();
  } finally {
    vi.unstubAllGlobals();
  }
});

it("keeps company colors across metric switches and distinguishes simultaneous metrics", () => {
  render(<Compare />);
  const lines = () =>
    Array.from(screen.getByRole("img").querySelectorAll("path[stroke]"));
  const colors = () => lines().map((line) => line.getAttribute("stroke"));
  const initial = colors();
  expect(new Set(initial).size).toBe(4);
  fireEvent.click(screen.getByText("比較項目を選ぶ"));
  fireEvent.change(screen.getByLabelText("指標"), {
    target: { value: "営業利益" },
  });
  expect(colors()).toEqual([initial[0], initial[2], initial[3]]);
  fireEvent.click(screen.getByLabelText("現在の比較に追加する"));
  fireEvent.change(screen.getByLabelText("指標"), {
    target: { value: "売上高・営業収益" },
  });
  fireEvent.click(screen.getByText("表示中の企業をすべて追加"));
  expect(colors().slice(3)).toEqual(initial);
  expect(lines()[0].getAttribute("stroke-dasharray")).not.toBe(
    lines()[3].getAttribute("stroke-dasharray"),
  );
});
