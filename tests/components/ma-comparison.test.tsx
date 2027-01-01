import { act, render, screen, fireEvent, within } from "@testing-library/react";
import { it, expect, vi } from "vitest";
import Compare from "@/app/compare/page";
import Panel from "@/app/compare/panel";
import { comparison } from "@/lib/data/ma-comparison";
const maRegion = () => screen.getByRole("region", { name: "4期MA比較" });
const maMetric = (name: string) => within(maRegion()).getByRole("radio", { name: (n) => n === name || n === `${name}（実数比較のみ）` });
const openCompanies = () => fireEvent.click(within(maRegion()).getByText(/企業を選ぶ（\d+社）/));

it("toggles all visible companies", () => {
  render(<Compare />);
  openCompanies();
  const bulk = screen.getByRole("button", { name: "全削除" });
  fireEvent.click(bulk);
  expect(screen.queryByRole("img")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "全追加" }));
  expect(screen.getByRole("img").querySelectorAll("path[stroke]")).toHaveLength(
    7,
  );
  expect(
    screen.queryByText(/初期表示に戻す|現在の比較に追加する|全解除/),
  ).toBeNull();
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
    slug: "company" + i,
    name: "企業" + i,
    points: Array.from({ length: 25 }, (_, k) => ({
      index: 100 - 5 * k,
      value: 100 - 5 * k,
    })),
  }));
  render(<Panel rows={rows} />);
  openCompanies();
fireEvent.click(screen.getByText("全追加"));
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
it("searches, switches metric and updates the selected quarter", () => {
  render(<Compare />);
  openCompanies();

  fireEvent.click(maMetric("営業費用"));
  expect(within(maRegion()).queryByRole("radio", { name: /営業CF/ })).toBeNull();
  expect(screen.getAllByRole("link", { name: / · 営業費用$/ })).toHaveLength(4);
  fireEvent.click(screen.getByText("全削除"));
  fireEvent.change(screen.getByLabelText("企業名・証券コード"), {
    target: { value: "9433" },
  });
  fireEvent.click(screen.getByRole("checkbox", { name: "KDDI株式会社" }));
  fireEvent.change(screen.getByLabelText("参照期"), { target: { value: "0" } });
  expect(
    screen.getByRole("link", { name: /KDDI株式会社 · 営業費用/ }),
  ).toHaveAttribute("href", "/companies/kddi#expense-quarterly-heading");
  expect(screen.getByRole("img")).toHaveAccessibleName(/KDDI株式会社営業費用/);
  expect(screen.getAllByText("0.0%")).toHaveLength(1);
});

it("fits the mobile chart and synchronizes tapped quarters with the cards", () => {
  vi.stubGlobal("matchMedia", () => ({
    matches: true,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
  try {
    render(<Compare />);
    const actual = screen.getByRole("img");
    expect(within(actual).getByText("4兆")).toBeInTheDocument();
    const periods = actual.querySelectorAll('rect[fill="transparent"]');
    const span = Number(periods[periods.length - 1].getAttribute("x")) - Number(periods[0].getAttribute("x"));
    expect(span).toBeGreaterThanOrEqual(295);
    fireEvent.click(screen.getByRole("tab", { name: "指数比較" }));
    const chart = screen.getByRole("img");
    expect(chart).not.toHaveTextContent(/[億兆]/);
    expect(chart.style.minWidth).toBe("");
    expect(
      screen.getByRole("button", { name: "企業を選ぶ（4社）" }),
    ).toBeVisible();
    expect(screen.getByRole("link", { name: /NTT · 営業収益/ })).toBeVisible();
    fireEvent.click(chart.querySelector('rect[fill="transparent"]')!);
    expect(screen.getByLabelText("参照期")).toHaveValue("0");
    expect(screen.getAllByText("0.0%")).toHaveLength(4);
  } finally {
    vi.unstubAllGlobals();
  }
});

it("switches the comparison to operating income without a separate add action", () => {
  render(<Compare />);
  openCompanies();
  fireEvent.click(screen.getByRole("tab", { name: "指数比較" }));
  fireEvent.click(maMetric("営業利益"));
  const chart = screen.getByRole("img");
  expect(chart).toHaveAccessibleName(
    /NTT株式会社営業利益.*KDDI株式会社営業利益.*ソフトバンク株式会社営業利益/,
  );
  expect(chart).not.toHaveAccessibleName(/売上|営業収益/);
  expect(screen.getAllByRole("link", { name: / · 営業利益$/ })).toHaveLength(3);
  expect(screen.getAllByRole("checkbox", { checked: true })).toHaveLength(4);
});

it("restores eligible companies on switching back, excluding manually removed companies", () => {
  render(<Compare />);
  openCompanies();
  fireEvent.click(screen.getByRole("tab", { name: "指数比較" }));
  fireEvent.click(screen.getByRole("checkbox", { name: "KDDI株式会社" }));
  fireEvent.click(maMetric("営業利益"));
  expect(screen.getByRole("img")).not.toHaveAccessibleName(/楽天|KDDI/);
  fireEvent.click(maMetric("売上高・営業収益"));
  expect(screen.getByRole("img")).toHaveAccessibleName(
    /楽天グループ株式会社売上収益/,
  );
  expect(screen.getByRole("img")).not.toHaveAccessibleName(/KDDI/);
});

it("retains the mobile metric when reopening the sheet", () => {
  vi.stubGlobal("matchMedia", () => ({
    matches: true,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
  try {
    render(<Compare />);
    const region = maRegion();
    region.querySelectorAll("dialog").forEach((d) => {
      const dialog = d as HTMLDialogElement;
      dialog.showModal = () => { dialog.open = true; };
      dialog.close = () => { dialog.open = false; fireEvent(dialog, new Event("close")); };
    });
    fireEvent.click(within(region).getByRole("button", { name: "売上高・営業収益" }));
    const sheet = within(region).getByRole("dialog", { name: "指標を選ぶ" });
    fireEvent.click(within(sheet).getByRole("button", { name: /^営業利益/ }));
    const open = () => fireEvent.click(within(region).getByRole("button", { name: /企業を選ぶ/ }));
    open();
    fireEvent.click(within(region).getByRole("button", { name: "完了（4社）" }));
    open();
    fireEvent.click(within(region).getByRole("button", { name: "完了（4社）" }));
    expect(within(region).getByRole("button", { name: "営業利益" })).toBeInTheDocument();
    expect(screen.getByRole("img")).not.toHaveAccessibleName(/売上|営業収益/);
    expect(screen.getByRole("link", { name: "NTT · 営業利益" })).toBeVisible();
    fireEvent.click(within(region).getByRole("button", { name: "営業利益" }));
    fireEvent.click(within(sheet).getByRole("button", { name: /^営業費用/ }));
    expect(within(screen.getByRole("img")).getByText("2.625兆")).toBeInTheDocument();
    fireEvent.click(within(region).getByRole("button", { name: "営業費用" }));
    fireEvent.click(within(sheet).getByRole("button", { name: /^純利益率/ }));
    expect(screen.getByRole("img")).not.toHaveTextContent(/[億兆]/);
  } finally {
    vi.unstubAllGlobals();
  }
});

it("keeps company colors across metric switches and back", () => {
  render(<Compare />);
  const lines = () =>
    Array.from(screen.getByRole("img").querySelectorAll("path[stroke]"));
  const colors = () => lines().map((line) => line.getAttribute("stroke"));
  const initial = colors();
  expect(new Set(initial).size).toBe(4);
  openCompanies();
  fireEvent.click(screen.getByRole("tab", { name: "指数比較" }));
  fireEvent.click(maMetric("営業利益"));
  expect(colors()).toEqual([initial[0], initial[2], initial[3]]);

  fireEvent.click(maMetric("売上高・営業収益"));
  expect(colors()).toEqual(initial);
});

it("limits bulk changes to search results and clears unavailable companies on full removal", () => {
  render(<Compare />);
  openCompanies();
  fireEvent.click(screen.getByRole("checkbox", { name: "KDDI株式会社" }));
  const search = screen.getByLabelText("企業名・証券コード");
  fireEvent.change(search, { target: { value: "9433" } });
  fireEvent.click(screen.getByText("全追加"));
  const lines = () => screen.getByRole("img").querySelectorAll("path[stroke]");
  expect(lines()).toHaveLength(4);
  fireEvent.click(screen.getByText("全削除"));
  expect(lines()).toHaveLength(3);
  fireEvent.change(search, { target: { value: "xxxx" } });
  expect(screen.queryByText(/全追加|全削除/)).toBeNull();
  expect(lines()).toHaveLength(3);
  fireEvent.change(search, { target: { value: "" } });
  fireEvent.click(screen.getByText("全追加"));
  expect(lines()).toHaveLength(7);
  fireEvent.click(maMetric("営業利益"));
  fireEvent.click(screen.getByText("全削除"));
  fireEvent.click(maMetric("売上高・営業収益"));
  expect(screen.queryByRole("img")).toBeNull();
});

it("compares actual moving averages on one scale and preserves quarter and focus", () => {
  const templates = comparison().filter((r) => r.key === "operatingRevenue");
  const rows = [200, 1000].map((base, i) => ({
    ...templates[i],
    base,
    points: [
      { index: 100, value: base },
      { index: 120, value: base * 1.2 },
    ],
  }));
  render(<Panel rows={rows} />);
  const actual = screen.getByRole("tab", { name: "実数比較", selected: true });
  const index = screen.getByRole("tab", { name: "指数比較" });
  const quarter = screen.getByLabelText("参照期");
  fireEvent.change(quarter, { target: { value: "0" } });
  const heights = () =>
    Array.from(
      screen.getByRole("img").querySelectorAll("path[stroke]"),
      (line) => {
        const last = line.parentElement!.querySelectorAll("path[transform]")[1];
        const y = Number(
          last
            .getAttribute("transform")!
            .match(/translate\([^ ]+ ([^)]+)\)/)![1],
        );
        expect(Number(line.getAttribute("d")!.split(" ").at(-1))).toBe(y);
        return y;
      },
    );
  const initial = heights();
  expect(screen.getByRole("img")).toHaveAccessibleName(/4期MA実数（百万円）/);
  expect(initial[1]).toBeLessThan(initial[0]);
  fireEvent.click(index);
  const indexed = heights();
  expect(indexed[0]).toEqual(indexed[1]);
  fireEvent.click(actual);
  expect(
    screen.getByRole("img").querySelector("line[stroke-dasharray]"),
  ).toBeNull();
  fireEvent.click(screen.getByText("全期間の実数"));
  expect(screen.getByText("1,200")).toBeVisible();
  expect(screen.getByText("240")).toBeVisible();
  fireEvent.keyDown(index, { key: "Home" });
  expect(actual).toHaveFocus();
  expect(heights()).toEqual(initial);
  expect(quarter).toHaveValue("0");
});

it("starts nonnegative amounts at zero and keeps gaps, zero and losses distinct", () => {
  const template = comparison().find((r) => r.base !== null)!;
  const data = (values: (number | null)[]) => [
    {
      ...template,
      base: 200,
      points: values.map((value) =>
        value === null ? null : { value, index: value / 2 },
      ),
    },
  ];
  const { rerender } = render(<Panel rows={data([200])} />);
  fireEvent.click(screen.getByText("実数比較"));
  const svg = screen.getByRole("img");
  expect(svg.textContent).not.toMatch(/-\d/);
  rerender(<Panel rows={data([200, 0, null, -50])} />);
  expect(
    svg.querySelector("path[stroke]")!.getAttribute("d")!.match(/[ML]/g),
  ).toEqual(["M", "L", "M"]);
  const markers = Array.from(svg.querySelectorAll("path[transform]"), (node) =>
    Number(
      node.getAttribute("transform")!.match(/translate\([^ ]+ ([^)]+)\)/)![1],
    ),
  );
  expect(markers).toHaveLength(3);
  const zeroY = Number(
    svg.querySelector('line[stroke-width="1.6"]')!.getAttribute("y1"),
  );
  expect(markers[1]).toBe(zeroY);
  expect(markers[2]).toBeGreaterThan(zeroY);
});

it("shows expense methodology, company links and actual amounts alongside indices", () => {
  render(<Compare />);
  openCompanies();
fireEvent.click(maMetric("営業費用"));
  expect(screen.getByText(/売上高・営業収益から営業利益を引いた額.*開示額と異なる/)).toBeVisible();
  for (const [name, slug] of [
    ["NTT株式会社", "ntt"],
    ["楽天グループ株式会社", "rakuten"],
    ["KDDI株式会社", "kddi"],
    ["ソフトバンク株式会社", "softbank"],
  ]) {
    expect(screen.getByRole("link", { name: new RegExp(name + " · 営業費用$") }))
      .toHaveAttribute("href", "/companies/" + slug + "#expense-quarterly-heading");
  }

  fireEvent.click(screen.getByRole("tab", { name: "指数比較" }));
  fireEvent.click(screen.getByText("全期間の指数"));
  const rakutenCell = () => {
    const table = screen.getByRole("table", { name: /2024年1〜3月＝100|4期MA（百万円）$/ });
    const column = within(table).getByRole("columnheader", {
      name: "楽天グループ株式会社 · 営業費用",
    }) as HTMLTableCellElement;
    const row = within(table).getByText("2024年4〜6月").closest("tr")!;
    return row.cells[column.cellIndex];
  };
  expect(rakutenCell()).toHaveTextContent(/^100\.4$/);
  fireEvent.click(screen.getByRole("tab", { name: "実数比較" }));
  expect(rakutenCell()).toHaveTextContent(/^572,199$/);
  fireEvent.click(screen.getByRole("tab", { name: "指数比較" }));
  expect(rakutenCell()).toHaveTextContent(/^100\.4$/);

  fireEvent.click(maMetric("設備投資額"));
  expect(screen.queryByText(/営業利益を引いた額/)).toBeNull();
  const links = screen.getAllByRole("link", { name: / · 設備投資額$/ });
  expect(links).toHaveLength(4);
  for (const link of links) {
    expect(link.getAttribute("href")).toMatch(/#free-cash-flow-chart$/);
  }
});

it.each(["EBITDA", "EBITDA算出用の減価償却費等"])("%sを4社で比較し定義差を示す", (metric) => {
  render(<Panel rows={comparison()} />);
  fireEvent.click(maMetric(metric));
  for (const name of ["NTT", "楽天", "KDDI", "ソフトバンク"]) {
    expect(screen.getAllByRole("link").some((link) => link.textContent?.includes(name))).toBe(true);
  }
  expect(screen.getByText(/楽天は差額を減価償却費等の加算額として算出/)).toBeInTheDocument();
});

it("選択指標を見出しに反映し、図と参照期表を同じ指標に更新する", () => {
  render(<Compare />);
  const result = within(screen.getByRole("tabpanel"));
  expect(result.getByRole("heading")).toHaveTextContent("売上高・営業収益");
  openCompanies();
  fireEvent.click(maMetric("営業利益"));
  expect(result.getByRole("heading")).toHaveTextContent(/^営業利益$/);
  expect(result.getByRole("img")).toHaveAccessibleName(/NTT株式会社営業利益/);
  expect(result.getByRole("link", { name: /NTT株式会社 · 営業利益/ })).toBeVisible();
  fireEvent.click(screen.getByRole("tab", { name: "実数比較" }));
  expect(result.getByRole("heading")).toHaveTextContent(/^営業利益$/);
  expect(result.getByRole("img")).toHaveAccessibleName(/実数（百万円）/);
  fireEvent.click(screen.getByText("全削除"));
  expect(result.getByRole("heading")).toHaveTextContent(/^営業利益$/);
  expect(result.getByText("比較する企業を選んでください。")).toBeInTheDocument();
});

it("比較図が横にはみ出す間だけキーボード操作と案内を提供する", () => {
  let resize = () => {};
  vi.stubGlobal("ResizeObserver", class {
    constructor(callback: () => void) { resize = callback; }
    observe() {}
    disconnect() {}
  });
  try {
    render(<Compare />);
    const viewport = screen.getByRole("img").parentElement!;
    let width = 640;
    Object.defineProperties(viewport, {
      clientWidth: { get: () => width },
      scrollWidth: { value: 820 },
    });
    act(() => resize());
    expect(screen.getByRole("region", { name: "4期MA比較グラフ" })).toBe(viewport);
    expect(viewport.tabIndex).toBe(0);
    expect(viewport).toHaveAccessibleDescription(/横にスクロール/);
    width = 820;
    act(() => resize());
    expect(viewport).not.toHaveAttribute("tabindex");
    expect(screen.queryByText(/横にスクロール/)).toBeNull();
  } finally {
    vi.unstubAllGlobals();
  }
});

it("restores actual-only profits unless manually removed", () => {
  render(<Compare />);
  openCompanies();
  fireEvent.click(maMetric("営業利益"));
  const tab = (name: string) => fireEvent.click(screen.getByRole("tab", { name }));
  tab("実数比較");
  expect(screen.getByRole("img")).toHaveAccessibleName(/楽天/);
  fireEvent.change(screen.getByLabelText("参照期"), { target: { value: "0" } });
  const row = screen.getByRole("link", { name: /楽天.* · 営業利益$/ }).closest("tr")!;
  expect(within(row).getAllByText("-42,483.75")).toHaveLength(2);
  expect(within(row).getAllByText("—")).toHaveLength(2);
  tab("指数比較");
  expect(screen.getByRole("img")).not.toHaveAccessibleName(/楽天/);
  tab("実数比較");
  fireEvent.click(screen.getByRole("checkbox", { name: "楽天グループ株式会社" }));
  tab("指数比較");
  tab("実数比較");
  expect(screen.getByRole("img")).not.toHaveAccessibleName(/楽天/);
});

it("excludes tax and cost metrics from MA comparison but keeps ratio metrics", () => {
  render(<Compare />);
  openCompanies();
  for (const removed of ["法人税等", "売上原価", "販売費及び一般管理費"]) {
    expect(within(maRegion()).queryByRole("radio", { name: removed })).toBeNull();
  }
  fireEvent.click(maMetric("ROIC（概算）"));
  expect(screen.getByRole("img").querySelectorAll("path[stroke]")).toHaveLength(4);
  fireEvent.click(screen.getByRole("tab", { name: "指数比較" }));
  expect(screen.getByRole("img").querySelectorAll("path[stroke]")).toHaveLength(3);
  expect(screen.getByRole("tabpanel")).toHaveTextContent("実数比較で確認できます");
});

it("lets users find and select Rakuten from the index tab for actual comparison", () => {
  render(<Compare />);
  openCompanies();
  fireEvent.click(maMetric("営業利益"));
  fireEvent.click(screen.getByRole("tab", { name: "指数比較" }));
  fireEvent.click(screen.getByText("全削除"));
  fireEvent.change(screen.getByLabelText("企業名・証券コード"), {
    target: { value: "4755" },
  });
  const rakuten = screen.getByRole("checkbox", { name: /楽天.*実数比較のみ/ });
  fireEvent.click(rakuten);
  expect(rakuten).toBeChecked();
  expect(screen.queryByRole("img")).toBeNull();
  fireEvent.click(screen.getByRole("tab", { name: "実数比較" }));
  expect(screen.getByRole("img")).toHaveAccessibleName(/楽天/);
  expect(screen.getByRole("img").querySelectorAll("path[stroke]")).toHaveLength(1);
});

it("switches to attributable profit in one click with company picker closed", () => {
  render(<Compare />);
  fireEvent.click(maMetric("親会社帰属利益"));
  fireEvent.click(screen.getByRole("tab", { name: "指数比較" }));
  const panel = within(screen.getByRole("tabpanel"));
  expect(panel.getByRole("heading")).toHaveTextContent(/^親会社帰属利益$/);
  expect(panel.getByText("選択4社・表示3社")).toBeInTheDocument();
  expect(panel.getByText(/楽天グループ（.*）は指数比較の対象外/)).toBeInTheDocument();
  expect(panel.getByRole("img").getAttribute("aria-label")).not.toContain("楽天");
  expect(panel.getAllByRole("link", { name: / · .*帰属.*利益$/ }).length).toBeGreaterThanOrEqual(3);
  fireEvent.click(screen.getByRole("tab", { name: "実数比較" }));
  expect(panel.getByText("選択4社・表示4社")).toBeInTheDocument();
  expect(panel.getByRole("img").getAttribute("aria-label")).toContain("楽天");
  fireEvent.click(maMetric("営業利益"));
  expect(panel.getByRole("heading")).toHaveTextContent(/^営業利益$/);
  expect(panel.queryByText(/親会社帰属利益.*対象外/)).toBeNull();
});

const stubCompact = () =>
  vi.stubGlobal("matchMedia", () => ({
    matches: true,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
const mockDialogs = (root: HTMLElement) => {
  root.querySelectorAll("dialog").forEach((d) => {
    const dialog = d as HTMLDialogElement;
    dialog.showModal = () => { dialog.open = true; };
    dialog.close = () => { dialog.open = false; fireEvent(dialog, new Event("close")); };
  });
};

it("スマホで指標を2タップで変更", () => {
  stubCompact();
  try {
    render(<Compare />);
    const region = maRegion();
    mockDialogs(region);
    expect(within(region).queryByText("選択4社・表示4社")).toBeNull();
    const headingButton = within(region).getByRole("button", { name: "売上高・営業収益" });
    expect(headingButton).toHaveAttribute("aria-haspopup", "dialog");
    fireEvent.click(headingButton);
    const sheet = within(region).getByRole("dialog", { name: "指標を選ぶ" });
    const options = within(sheet).getAllByRole("button").filter((b) => b.textContent !== "閉じる");
    expect(options).toHaveLength(10);
    expect(within(sheet).getByRole("button", { name: /売上高・営業収益/ })).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(within(sheet).getByRole("button", { name: /^営業利益/ }));
    expect((sheet as HTMLDialogElement).open).toBe(false);
    expect(within(region).getAllByRole("heading")).toHaveLength(1);
    expect(within(region).getByRole("button", { name: "営業利益" })).toBeInTheDocument();
    expect(within(region).getByRole("img")).toHaveAccessibleName(/NTT株式会社営業利益/);
    expect(within(region).getByRole("link", { name: "NTT · 営業利益" })).toBeVisible();
    fireEvent.click(within(region).getByRole("tab", { name: "指数比較" }));
    expect(within(region).getByText("選択4社・表示3社")).toBeInTheDocument();
    expect(within(region).getByText(/楽天グループ（.*）は指数比較の対象外/)).toBeInTheDocument();
    fireEvent.click(within(region).getByRole("tab", { name: "実数比較" }));
    expect(within(region).queryByText("選択4社・表示4社")).toBeNull();
    expect(within(region).getByRole("img").getAttribute("aria-label")).toContain("楽天");
    expect(within(region).getByRole("button", { name: "企業を選ぶ（4社）" })).toBeInTheDocument();
  } finally {
    vi.unstubAllGlobals();
  }
});

it("スマホの指標シートを閉じる・同じ指標では検索語と参照期を保持し、変更時だけ検索語を消す", () => {
  stubCompact();
  try {
    render(<Compare />);
    const region = maRegion();
    mockDialogs(region);
    fireEvent.change(within(region).getByLabelText("参照期"), { target: { value: "0" } });
    fireEvent.click(within(region).getByRole("button", { name: "企業を選ぶ（4社）" }));
    fireEvent.change(within(region).getByLabelText("企業名・証券コード"), { target: { value: "943" } });
    fireEvent.click(within(region).getByRole("button", { name: "完了（4社）" }));
    const headingButton = within(region).getByRole("button", { name: "売上高・営業収益" });
    fireEvent.click(headingButton);
    let sheet = within(region).getByRole("dialog", { name: "指標を選ぶ" });
    fireEvent.click(within(sheet).getByRole("button", { name: "閉じる" }));
    expect(headingButton).toHaveFocus();
    expect(within(region).getByLabelText("参照期")).toHaveValue("0");
    fireEvent.click(headingButton);
    sheet = within(region).getByRole("dialog", { name: "指標を選ぶ" });
    fireEvent.click(within(sheet).getByRole("button", { name: /売上高・営業収益/ }));
    expect((sheet as HTMLDialogElement).open).toBe(false);
    fireEvent.click(within(region).getByRole("button", { name: "企業を選ぶ（4社）" }));
    expect(within(region).getByLabelText("企業名・証券コード")).toHaveValue("943");
    fireEvent.click(within(region).getByRole("button", { name: "完了（4社）" }));
    fireEvent.click(headingButton);
    sheet = within(region).getByRole("dialog", { name: "指標を選ぶ" });
    fireEvent.click(within(sheet).getByRole("button", { name: /^営業利益/ }));
    expect(within(region).getByLabelText("参照期")).toHaveValue("0");
    fireEvent.click(within(region).getByRole("button", { name: "企業を選ぶ（4社）" }));
    expect(within(region).getByLabelText("企業名・証券コード")).toHaveValue("");
  } finally {
    vi.unstubAllGlobals();
  }
});

it("スマホで0社でも指標変更と企業再選択ができる", () => {
  stubCompact();
  try {
    render(<Compare />);
    const region = maRegion();
    mockDialogs(region);
    fireEvent.click(within(region).getByRole("button", { name: "企業を選ぶ（4社）" }));
    fireEvent.click(within(region).getByRole("button", { name: "全削除" }));
    fireEvent.click(within(region).getByRole("button", { name: "完了（0社）" }));
    expect(within(region).getByText("比較する企業を選んでください。")).toBeInTheDocument();
    fireEvent.click(within(region).getByRole("button", { name: "売上高・営業収益" }));
    const sheet = within(region).getByRole("dialog", { name: "指標を選ぶ" });
    fireEvent.click(within(sheet).getByRole("button", { name: /^営業利益/ }));
    expect(within(region).getByRole("button", { name: "営業利益" })).toBeInTheDocument();
    expect(within(region).getByText("比較する企業を選んでください。")).toBeInTheDocument();
    fireEvent.click(within(region).getByRole("button", { name: "企業を選ぶ（0社）" }));
    fireEvent.click(within(region).getByRole("button", { name: "全追加" }));
    fireEvent.click(within(region).getByRole("button", { name: "完了（7社）" }));
    expect(within(region).getByRole("img")).toHaveAccessibleName(/NTT株式会社営業利益/);
  } finally {
    vi.unstubAllGlobals();
  }
});

it("MAの注釈は図の下", () => {
  stubCompact();
  try {
    render(<Compare />);
    const region = maRegion();
    mockDialogs(region);
    fireEvent.click(within(region).getByRole("button", { name: "売上高・営業収益" }));
    const sheet = within(region).getByRole("dialog", { name: "指標を選ぶ" });
    fireEvent.click(within(sheet).getByRole("button", { name: /^営業利益/ }));
    fireEvent.click(within(region).getByRole("tab", { name: "指数比較" }));
    const panel = within(region).getByRole("tabpanel");
    const img = within(panel).getByRole("img");
    const note = within(panel).getByRole("note", { name: "比較対象の注記" });
    expect(note).toHaveTextContent(/楽天グループ（.*）は指数比較の対象外のため、実数比較で確認できます。/);
    expect(Boolean(img.compareDocumentPosition(note) & Node.DOCUMENT_POSITION_FOLLOWING)).toBe(true);
    expect(Boolean(note.compareDocumentPosition(within(panel).getByLabelText("参照期")) & Node.DOCUMENT_POSITION_FOLLOWING)).toBe(true);
    const count = within(panel).getByText("選択4社・表示3社");
    expect(Boolean(count.compareDocumentPosition(img) & Node.DOCUMENT_POSITION_FOLLOWING)).toBe(true);
    expect(within(panel).getAllByText(/は指数比較の対象外のため/)).toHaveLength(1);
    const legend = within(panel).getByRole("list", { name: "グラフの凡例" });
    expect(within(legend).getAllByRole("listitem").map((li) => li.textContent?.trim())).toEqual(["NTT", "KDDI", "ソフトバンク"]);
    expect(within(legend).queryByRole("button")).toBeNull();
    fireEvent.click(within(region).getByRole("tab", { name: "実数比較" }));
    const legend4 = within(panel).getByRole("list", { name: "グラフの凡例" });
    expect(within(legend4).getAllByRole("listitem").map((li) => li.textContent?.trim())).toEqual(["NTT", "楽天グループ", "KDDI", "ソフトバンク"]);
    const note2 = within(panel).getByRole("note", { name: "比較対象の注記" });
    expect(note2).toHaveTextContent(/指数と基準比を「—」で表示します/);
    const img2 = within(panel).getByRole("img");
    expect(Boolean(img2.compareDocumentPosition(note2) & Node.DOCUMENT_POSITION_FOLLOWING)).toBe(true);
  } finally {
    vi.unstubAllGlobals();
  }
});

it("MAで対象外企業だけ選択時は空状態の下に理由を残す", () => {
  stubCompact();
  try {
    render(<Compare />);
    const region = maRegion();
    mockDialogs(region);
    fireEvent.click(within(region).getByRole("button", { name: "売上高・営業収益" }));
    fireEvent.click(within(within(region).getByRole("dialog", { name: "指標を選ぶ" })).getByRole("button", { name: /^営業利益/ }));
    fireEvent.click(within(region).getByRole("tab", { name: "指数比較" }));
    fireEvent.click(within(region).getByRole("button", { name: "企業を選ぶ（4社）" }));
    fireEvent.click(within(region).getByRole("button", { name: "全削除" }));
    fireEvent.change(within(region).getByLabelText("企業名・証券コード"), { target: { value: "4755" } });
    fireEvent.click(within(region).getByRole("checkbox", { name: /楽天/ }));
    fireEvent.click(within(region).getByRole("button", { name: /完了/ }));
    const panel = within(region).getByRole("tabpanel");
    expect(within(panel).queryByRole("img")).toBeNull();
    expect(within(panel).queryByRole("list", { name: "グラフの凡例" })).toBeNull();
    const empty = within(panel).getByText(/選択中の企業は指数比較の対象外です/);
    const note = within(panel).getByRole("note", { name: "比較対象の注記" });
    expect(note).toHaveTextContent(/楽天グループ（/);
    expect(Boolean(empty.compareDocumentPosition(note) & Node.DOCUMENT_POSITION_FOLLOWING)).toBe(true);
    expect(panel.textContent?.match(/実数比較で確認できます/g)).toHaveLength(1);
    fireEvent.click(within(region).getByRole("tab", { name: "実数比較" }));
    expect(within(panel).getByRole("img").getAttribute("aria-label")).toContain("楽天");
    fireEvent.click(within(region).getByRole("tab", { name: "指数比較" }));
    fireEvent.click(within(region).getByRole("button", { name: "営業利益" }));
    fireEvent.click(within(within(region).getByRole("dialog", { name: "指標を選ぶ" })).getByRole("button", { name: /売上高・営業収益/ }));
    expect(within(panel).queryByRole("note", { name: "比較対象の注記" })).toBeNull();
  } finally {
    vi.unstubAllGlobals();
  }
});

it("比較の説明を初期状態で閉じ、企業・指標とグラフを操作可能に保つ", () => {
  render(<Compare />);
  const explanation = screen.getByText(/4期移動平均（売上高・営業収益/);
  expect(explanation).not.toBeVisible();
  const toggle = screen.getByText("比較できる指標");
  const actual = screen.getByRole("tab", { name: "実数比較" });
  fireEvent.click(actual);
  fireEvent.click(toggle);
  expect(explanation).toBeVisible();
  expect(screen.getByText("比較対象について").closest("details")).not.toHaveAttribute("open");
  fireEvent.click(toggle);
  expect(explanation).not.toBeVisible();
  expect(actual).toHaveAttribute("aria-selected", "true");
  expect(screen.getByRole("img")).toBeVisible();
});

it("日立の調整後営業利益を営業利益比較に定義差注記付きで出し、外すと注記も消える", () => {
  render(<Compare />);
  openCompanies();
  fireEvent.click(maMetric("営業利益"));
  fireEvent.click(within(maRegion()).getByRole("button", { name: "全追加" }));
  const panel = within(maRegion()).getByRole("tabpanel");
  expect(within(panel).getByRole("note", { name: "日立の指標注記" })).toHaveTextContent(
    "日立製作所は会社公表の調整後営業利益を使用しています。他社の営業利益とは定義が異なります。",
  );
  expect(within(panel).getAllByRole("rowheader", { name: /日立製作所.*調整後営業利益/ }).length).toBeGreaterThanOrEqual(1);
  fireEvent.click(within(panel).getByText("出典"));
  expect(within(panel).getAllByRole("link", { name: /日立.*決算補足資料/ }).length).toBeGreaterThan(0);
  expect(within(panel).getByRole("link", { name: /日立製作所.*調整後営業利益/ })).toHaveAttribute(
    "href", "/companies/hitachi#adjustedOperatingIncome-chart",
  );
  fireEvent.click(within(maRegion()).getByRole("checkbox", { name: /日立製作所/ }));
  expect(within(panel).queryByRole("note", { name: "日立の指標注記" })).toBeNull();
  fireEvent.click(within(maRegion()).getByRole("checkbox", { name: /日立製作所/ }));
  expect(within(panel).getByRole("note", { name: "日立の指標注記" })).toBeInTheDocument();
  fireEvent.click(within(maRegion()).getByRole("tab", { name: "指数比較" }));
  expect(within(panel).getByRole("note", { name: "日立の指標注記" })).toBeInTheDocument();
  fireEvent.change(within(panel).getByLabelText("参照期"), { target: { value: "0" } });
  expect(within(panel).getAllByText("188,925").length).toBeGreaterThan(0);
  fireEvent.click(maMetric("売上高・営業収益"));
  expect(within(panel).queryByRole("note", { name: "日立の指標注記" })).toBeNull();
});

it("日立の費用・概算ROICの算出条件を表示対象に合わせる", () => {
  render(<Compare />);
  openCompanies();
  fireEvent.click(maMetric("営業費用"));
  fireEvent.click(screen.getByRole("checkbox", { name: /日立製作所/ }));
  const note = () => screen.queryByRole("note", { name: "日立の指標注記" });
  expect(note()).toHaveTextContent("日立製作所の営業費用は売上原価と販管費の合計です。");
  fireEvent.change(screen.getByLabelText("参照期"), { target: { value: "0" } });
  expect(screen.getAllByText("2,243,225").length).toBeGreaterThan(0);
  expect(screen.getByRole("link", { name: /日立製作所.*営業費用/ })).toHaveAttribute("href", "/companies/hitachi#expense-quarterly-heading");
  fireEvent.click(maMetric("ROIC（概算）"));
  fireEvent.click(screen.getByRole("tab", { name: "指数比較" }));
  expect(note()).toHaveTextContent("日立製作所のROICは、調整後営業利益を使った当サイトの概算で、会社公表ROICとは異なります。");
  expect(screen.getAllByText(/ROIC（概算・調整後営業利益ベース）/).length).toBeGreaterThan(0);
  fireEvent.click(screen.getByRole("checkbox", { name: /日立製作所/ }));
  expect(note()).toBeNull();
});

it("前後の四半期を1回ずつ移動し、先頭と末尾では止まる", () => {
  render(<Compare />);
  const ref = screen.getByLabelText("参照期");
  const prev = screen.getByRole("button", { name: "前の四半期" });
  const next = screen.getByRole("button", { name: "次の四半期" });
  expect(next).toBeDisabled();
  fireEvent.click(prev);
  expect(ref).toHaveValue("9");
  fireEvent.click(next);
  expect(ref).toHaveValue("10");
  fireEvent.change(ref, { target: { value: "0" } });
  expect(prev).toBeDisabled();
  fireEvent.click(next);
  expect(ref).toHaveValue("1");
});

it("全角の証券コードや英字略称で企業を絞り込める", () => {
  render(<Compare />);
  openCompanies();
  const search = screen.getByRole("searchbox");
  fireEvent.change(search, { target: { value: " ６５０１ " } });
  expect(screen.getAllByRole("checkbox").map((item) => item.closest("label")?.textContent)).toEqual([expect.stringContaining("日立製作所")]);
  fireEvent.change(search, { target: { value: "ＮＥＣ" } });
  fireEvent.click(screen.getByRole("button", { name: "全追加" }));
  expect(screen.getByRole("checkbox", { name: /日本電気/ })).toBeChecked();
  expect(screen.getByRole("link", { name: /日本電気.*売上/ })).toBeInTheDocument();
});

it("指標シートを閉じてポインターの下に図が現れても参照期を動かさない", () => {
  render(<Compare />);
  const first = screen.getByRole("img").querySelector('rect[fill="transparent"]')!;
  const ref = screen.getByLabelText("参照期");
  fireEvent.pointerOver(first, { pointerType: "mouse" });
  expect(ref).toHaveValue("10");
  fireEvent.pointerMove(first, { pointerType: "mouse" });
  expect(ref).toHaveValue("0");
});

it("指標を切り替えても企業の線種とマーカーが変わらない", () => {
  render(<Compare />);
  const styles = () => Array.from(screen.getByRole("img").querySelectorAll("path[stroke]"), (p) => [
    p.getAttribute("stroke"),
    p.getAttribute("stroke-dasharray"),
    p.parentElement?.querySelector("path[transform]")?.getAttribute("d"),
  ]);
  const revenue = styles();
  expect(revenue).toHaveLength(4);
  fireEvent.click(maMetric("営業費用"));
  expect(styles()).toEqual(revenue);
  fireEvent.click(maMetric("ROIC（概算）"));
  expect(styles()).toEqual(revenue);
});

it("スマホで日立・NEC・富士通に切り替えて参照期と個別選択を維持できる", () => {
  stubCompact();
  try {
    render(<Compare />);
    const region = maRegion();
    mockDialogs(region);
    fireEvent.change(screen.getByLabelText("参照期"), { target: { value: "1" } });
    const opener = screen.getByRole("button", { name: "企業を選ぶ（4社）" });
    fireEvent.click(opener);
    const picker = within(screen.getByRole("dialog", { name: "企業を選ぶ" }));
    fireEvent.click(picker.getByRole("button", { name: "日立・NEC・富士通のみ" }));
    expect(picker.getAllByRole("checkbox", { checked: true })).toHaveLength(3);
    for (const [name, code] of [["日立製作所", "6501"], ["日本電気", "6701"], ["富士通", "6702"]]) {
      const box = picker.getByRole("checkbox", { name });
      expect(box).toBeChecked();
      expect(box).toHaveAccessibleDescription(code);
    }
    fireEvent.click(picker.getByRole("checkbox", { name: "NTT" }));
    fireEvent.click(picker.getByRole("button", { name: "完了（4社）" }));
    expect(opener).toHaveFocus();
    expect(screen.getByLabelText("参照期")).toHaveValue("1");
    expect(screen.getByRole("img")).toHaveAccessibleName(/NTT.*日立製作所.*日本電気.*富士通/);
  } finally {
    vi.unstubAllGlobals();
  }
});

it("一部の企業に系列がないときはその組を隠し、組の切替で以前の選択を残さない", () => {
  const rows = comparison().filter((row) => !(row.slug === "nec" && row.key === "operatingIncome"));
  render(<Panel rows={rows} />);
  openCompanies();
  fireEvent.click(screen.getByRole("button", { name: "日立・NEC・富士通のみ" }));
  fireEvent.click(maMetric("営業利益"));
  expect(screen.queryByRole("button", { name: "日立・NEC・富士通のみ" })).toBeNull();
  expect(screen.getByText(/日本電気はこの指標で比較できません/)).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: "通信4社のみ" }));
  fireEvent.click(maMetric("売上高・営業収益"));
  expect(screen.getAllByRole("checkbox", { checked: true })).toHaveLength(4);
  expect(screen.getByRole("checkbox", { name: "日本電気株式会社" })).not.toBeChecked();
});

it("富士通EBITDA系の部分欠測期間と理由を注記する", () => {
  render(<Compare />);
  openCompanies();
  fireEvent.click(maMetric("EBITDA"));
  fireEvent.click(within(maRegion()).getByRole("button", { name: "全追加" }));
  const panel = within(maRegion()).getByRole("tabpanel");
  expect(within(panel).getByText(/富士通の基準期（2024年1〜3月）は2023年度通期合計/)).toBeInTheDocument();
  expect(within(panel).getByText(/2024年4〜6月〜2024年10〜12月は、継続事業の四半期内訳を会社資料で確認できていないため表示していません/)).toBeInTheDocument();
});
