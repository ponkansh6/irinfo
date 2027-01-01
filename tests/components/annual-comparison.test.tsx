import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { it, expect, vi } from "vitest";
import { AnnualChart, styleRows } from "@/app/compare/chart";
import Compare from "@/app/compare/page";
const annualRegion = () => screen.getByRole("region", { name: "長期比較" });
const annualMetric = (name: string) => within(annualRegion()).getByRole("radio", { name: (n) => n === name || n === `${name}（実数比較のみ）` });

it("shows MA by default and switches to annual personnel comparison", () => {
  render(<Compare />);

  expect(screen.getByRole("heading", { name: "売上高・営業収益" })).toBeInTheDocument();
  expect(screen.getByRole("tab", { name: "実数比較", selected: true })).toBeInTheDocument();
  expect(screen.getByRole("tablist", { name: "比較方法" })).toBeInTheDocument();
  expect(within(screen.getByRole("tablist", { name: "比較方法" })).getAllByRole("tab").map((tab) => tab.textContent)).toEqual(["実数比較", "指数比較"]);
  for (const name of ["売上原価", "販売費及び一般管理費", "法人税等"]) expect(screen.queryByRole("radio", { name })).toBeNull();
  expect(screen.getByRole("radio", { name: "営業費用" })).toBeInTheDocument();
  expect(screen.getByRole("radio", { name: "EBITDA算出用の減価償却費等" })).toBeInTheDocument();

  fireEvent.click(screen.getByRole("radio", { name: "長期比較" }));

  expect(screen.getByRole("heading", { name: "人件費" })).toBeInTheDocument();
  const annual = screen.getByRole("tabpanel", { name: "実数比較" });
  for (const name of ["NTT株式会社", "楽天グループ株式会社", "KDDI株式会社", "ソフトバンク株式会社", "株式会社日立製作所", "日本電気株式会社", "富士通株式会社"]) {
    expect(within(annual).getAllByText(name).length).toBeGreaterThan(0);
  }
  expect(within(annual).getAllByRole("cell", { name: "2025年度" })).toHaveLength(6);
  expect(within(annual).getAllByText("2025年12月期").length).toBeGreaterThan(0);
  expect(within(annual).getAllByText("3,214,887").length).toBeGreaterThan(0);
  expect(within(annual).getAllByText("380,873").length).toBeGreaterThan(0);

  expect(screen.queryByRole("tablist", { name: "比較方法" })).toBeNull();
  expect(screen.getByRole("tablist", { name: "長期の比較方法" })).toBeInTheDocument();
  expect(screen.getByRole("tab", { name: "実数比較", selected: true })).toBeInTheDocument();
  expect(screen.queryByRole("heading", { name: "売上高・営業収益" })).toBeNull();
});

it("syncs reference year, shows missing as データなし, and renders 12-row full table", () => {
  render(<Compare />);
  fireEvent.click(screen.getByRole("radio", { name: "長期比較" }));
  const annual = screen.getByRole("tabpanel", { name: "実数比較" });

  const refSelect = within(annual).getByLabelText("参照年度");
  expect(refSelect).toHaveValue("2025");

  const getRefTable = () => within(annual).getAllByRole("table", { name: "人件費（百万円）" }).find((t) => t.querySelectorAll("tbody tr").length === 7)!;

  fireEvent.change(refSelect, { target: { value: "2014" } });
  const sbRow = within(getRefTable()).getByRole("row", { name: /ソフトバンク株式会社/ });
  expect(within(sbRow).getByText("データなし")).toBeInTheDocument();
  expect(within(sbRow).getByText("2014年度")).toBeInTheDocument();

  fireEvent.change(refSelect, { target: { value: "2015" } });
  const sbRow2 = within(getRefTable()).getByRole("row", { name: /ソフトバンク株式会社/ });
  expect(within(sbRow2).getByText("175,735")).toBeInTheDocument();

  fireEvent.change(refSelect, { target: { value: "2025" } });
  const sbRow3 = within(getRefTable()).getByRole("row", { name: /ソフトバンク株式会社/ });
  expect(within(sbRow3).getByText("581,904")).toBeInTheDocument();

  fireEvent.click(within(annual).getByText("全期間の人件費（百万円）"));
  const tables = within(annual).getAllByRole("table", { name: "人件費（百万円）" });
  const full = tables.find((t) => t.querySelectorAll("tbody tr").length === 12)!;
  expect(full).toBeTruthy();
  expect(full.querySelectorAll("tbody tr")).toHaveLength(12);

  const chart = within(annual).getByRole("img", { name: /人件費の年次実績/ });
  const groups = Array.from(chart.querySelectorAll("g")).filter((g) => g.querySelector("path[stroke]"));
  expect(groups).toHaveLength(8); // 7社＋グリッド
  // ソフトバンクとNECは2014年度欠測のため点が11個
  expect(groups.filter((g) => g.querySelectorAll("path[transform]").length === 11)).toHaveLength(2);
});

const getAnnualPanel = () => screen.getByRole("tabpanel");
const getTable = (caption: string, bodyRows: number) =>
  within(getAnnualPanel())
    .getAllByRole("table", { name: caption })
    .find((t) => t.querySelectorAll("tbody tr").length === bodyRows)!;

it("keeps the 2015 base when switching value/index, changing reference year, and removing a company", () => {
  render(<Compare />);
  fireEvent.click(screen.getByRole("radio", { name: "長期比較" }));

  fireEvent.click(screen.getByRole("tab", { name: "指数比較" }));
  expect(getAnnualPanel()).toHaveTextContent("2015年度＝100（指数110は＋10%）");
  expect(getAnnualPanel()).not.toHaveTextContent("各社の人件費が基準年度から10%増えると");
  expect(within(getAnnualPanel()).getByRole("img").textContent).toContain("100");
  const refSelect = within(getAnnualPanel()).getByLabelText("参照年度");
  expect(refSelect).toHaveValue("2025");
  let row = within(getTable("人件費指数（2015年度＝100）", 7)).getByRole("row", { name: /ソフトバンク株式会社/ });
  expect(within(row).getByText("331.1")).toBeInTheDocument();

  fireEvent.change(refSelect, { target: { value: "2014" } });
  row = within(getTable("人件費指数（2015年度＝100）", 7)).getByRole("row", { name: /NTT株式会社/ });
  expect(within(row).getByText("99.2")).toBeInTheDocument();

  const sbCheckbox = within(annualRegion()).getByRole("checkbox", { name: /ソフトバンク株式会社/ });
  fireEvent.click(sbCheckbox);
  expect(within(getTable("人件費指数（2015年度＝100）", 6)).getByRole("row", { name: /NTT株式会社/ })).toHaveTextContent("99.2");
  expect(within(getAnnualPanel()).getByRole("img").getAttribute("aria-label")).toMatch(/人件費指数（2015年度＝100）/);

  fireEvent.click(screen.getByRole("tab", { name: "実数比較" }));
  expect(getAnnualPanel()).not.toHaveTextContent("人件費は正の金額で表示し");
  expect(within(getAnnualPanel()).getByRole("img").textContent).toContain("0");
  expect(within(getTable("人件費（百万円）", 6)).getByRole("row", { name: /NTT株式会社/ })).toHaveTextContent("2,280,200");

  fireEvent.click(screen.getByRole("tab", { name: "指数比較" }));
  expect(within(getTable("人件費指数（2015年度＝100）", 6)).getByRole("row", { name: /NTT株式会社/ })).toHaveTextContent("99.2");

  fireEvent.click(within(getAnnualPanel()).getByText("全期間の人件費指数（2015年度＝100）"));
  const full = within(getAnnualPanel()).getAllByRole("table", { name: "人件費指数（2015年度＝100）" }).find((t) => t.querySelectorAll("tbody tr").length === 12)!;
  expect(within(full).getByRole("row", { name: /2015年度/ })).toHaveTextContent("100");
  const row2014 = within(full).getByRole("row", { name: /2014年度/ });
  expect(within(row2014).getByText("99.2")).toBeInTheDocument();
});

it("moves annual comparison tabs with arrow keys, Home and End without touching MA tabs", () => {
  render(<Compare />);
  fireEvent.click(screen.getByRole("radio", { name: "長期比較" }));
  const valueTab = screen.getByRole("tab", { name: "実数比較" });
  const indexTab = screen.getByRole("tab", { name: "指数比較" });
  valueTab.focus();
  fireEvent.keyDown(valueTab, { key: "ArrowRight" });
  expect(indexTab).toHaveFocus();
  expect(indexTab).toHaveAttribute("aria-selected", "true");
  expect(getAnnualPanel()).toHaveAttribute("aria-labelledby", "annual-index");
  fireEvent.keyDown(indexTab, { key: "ArrowLeft" });
  expect(valueTab).toHaveFocus();
  expect(valueTab).toHaveAttribute("aria-selected", "true");
  fireEvent.keyDown(indexTab, { key: "Home" });
  expect(valueTab).toHaveFocus();
  expect(valueTab).toHaveAttribute("aria-selected", "true");
  fireEvent.keyDown(valueTab, { key: "End" });
  expect(indexTab).toHaveFocus();
  expect(indexTab).toHaveAttribute("aria-selected", "true");
  expect(within(screen.getByRole("tablist", { name: "長期の比較方法" })).getAllByRole("tab").map((tab) => tab.textContent)).toEqual(["実数比較", "指数比較"]);
  expect(screen.queryByRole("tablist", { name: "比較方法" })).toBeNull();
});

it("toggles company selection, keeps catalog colors, and handles empty selection", () => {
  render(<Compare />);
  fireEvent.click(screen.getByRole("radio", { name: "長期比較" }));
  const panel = getAnnualPanel();
  const checkbox = (name: RegExp | string) => within(annualRegion()).getByRole("checkbox", { name });
  const imgName = () => within(panel).getByRole("img").getAttribute("aria-label");
  expect(within(panel).getByRole("img").querySelectorAll("path[stroke]")).toHaveLength(7);

  fireEvent.click(checkbox(/楽天グループ株式会社/));
  expect(within(panel).getByRole("img").querySelectorAll("path[stroke]")).toHaveLength(6);
  expect(imgName()).not.toMatch(/楽天/);
  const nttColor = checkbox(/NTT株式会社/).closest("label")!.style.color;
  expect(nttColor).toBeTruthy();

  fireEvent.click(within(annualRegion()).getByRole("button", { name: "全追加" }));
  expect(within(panel).getByRole("img").querySelectorAll("path[stroke]")).toHaveLength(7);
  expect(imgName()).toMatch(/楽天/);

  fireEvent.click(within(annualRegion()).getByRole("button", { name: "全削除" }));
  expect(within(panel).queryByRole("img")).toBeNull();
  expect(within(panel).getByText("比較する企業を選んでください。")).toBeInTheDocument();
  expect(within(annualRegion()).getAllByRole("checkbox")).toHaveLength(7);

  fireEvent.click(checkbox(/KDDI株式会社/));
  expect(within(panel).getByRole("img").querySelectorAll("path[stroke]")).toHaveLength(1);
  expect(checkbox(/NTT株式会社/).closest("label")!.style.color).toBe(nttColor);
  expect(within(getTable("人件費（百万円）", 1)).getByRole("row", { name: /KDDI株式会社/ })).toHaveTextContent("586,981");
});

it("shows company-specific definitions and report links including SoftBank listing documents", () => {
  render(<Compare />);
  fireEvent.click(screen.getByRole("radio", { name: "長期比較" }));
  fireEvent.click(within(getAnnualPanel()).getByText("各社の定義と出典"));
  expect(within(getAnnualPanel()).getByRole("link", { name: /ソフトバンク株式会社.*上場時有価証券届出書/ })).toHaveAttribute("href", "https://f.irbank.net/pdf/E04426/etc/S100EJ15.pdf");
  expect(within(getAnnualPanel()).queryByText(/四半期/)).toBeNull();
});

it("keeps MA and annual selections independent across switching", () => {
  render(<Compare />);
  const switchTo = (name: "4期MA比較" | "長期比較") =>
    fireEvent.click(screen.getByRole("radio", { name }));

  fireEvent.click(screen.getByRole("tab", { name: "実数比較" }));
  fireEvent.click(within(screen.getByRole("region", { name: "4期MA比較" })).getByRole("radio", { name: "営業利益" }));
  fireEvent.change(screen.getByLabelText("参照期"), { target: { value: "0" } });
  fireEvent.click(screen.getByRole("button", { name: /楽天グループ株式会社.*を外す/ }));
  expect(screen.getByRole("heading", { name: "営業利益" })).toBeInTheDocument();
  expect(screen.getByLabelText("参照期")).toHaveValue("0");

  switchTo("長期比較");
  fireEvent.click(screen.getByRole("tab", { name: "指数比較" }));
  fireEvent.click(within(annualRegion()).getByRole("checkbox", { name: /NTT株式会社/ }));
  fireEvent.change(within(getAnnualPanel()).getByLabelText("参照年度"), { target: { value: "2015" } });
  expect(getTable("人件費指数（2015年度＝100）", 6)).toBeInTheDocument();
  expect(screen.queryByRole("heading", { name: "営業利益" })).toBeNull();

  switchTo("4期MA比較");
  expect(screen.getByRole("heading", { name: "営業利益" })).toBeInTheDocument();
  expect(screen.getByRole("tab", { name: "実数比較", selected: true })).toBeInTheDocument();
  expect(screen.getByLabelText("参照期")).toHaveValue("0");
  expect(screen.queryByRole("tablist", { name: "長期の比較方法" })).toBeNull();

  switchTo("長期比較");
  expect(screen.getByRole("tab", { name: "指数比較", selected: true })).toBeInTheDocument();
  expect(within(getAnnualPanel()).getByLabelText("参照年度")).toHaveValue("2015");
  expect(getTable("人件費指数（2015年度＝100）", 6)).toBeInTheDocument();
  expect(screen.queryByRole("tablist", { name: "比較方法" })).toBeNull();
});

it("provides scroll guidance and mobile controls only when needed", () => {
  let resize = () => {};
  vi.stubGlobal("ResizeObserver", class {
    constructor(callback: () => void) { resize = callback; }
    observe() {}
    disconnect() {}
  });
  try {
    render(<Compare />);
    fireEvent.click(screen.getByRole("radio", { name: "長期比較" }));
    const viewport = within(getAnnualPanel()).getByRole("img").parentElement!;
    let width = 640;
    Object.defineProperties(viewport, {
      clientWidth: { get: () => width },
      scrollWidth: { value: 820 },
    });
    act(() => resize());
    expect(screen.getByRole("region", { name: "人件費の長期比較グラフ" })).toBe(viewport);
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

it("keeps years, amounts and select readable in compact layout", () => {
  vi.stubGlobal("matchMedia", () => ({
    matches: true,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
  try {
    render(<Compare />);
    fireEvent.click(screen.getByRole("radio", { name: "長期比較" }));
    const panel = getAnnualPanel();
    const chart = within(panel).getByRole("img");
    expect(chart.style.minWidth).toBe("");
    expect(within(chart).getByText("3兆")).toBeInTheDocument();
    const periods = chart.querySelectorAll('rect[fill="transparent"]');
    const span = Number(periods[periods.length - 1].getAttribute("x")) - Number(periods[0].getAttribute("x"));
    expect(span).toBeGreaterThanOrEqual(295);
    expect(within(panel).getByLabelText("参照年度")).toHaveValue("2025");
    expect(within(getTable("人件費（百万円）", 7)).getByRole("row", { name: /NTT株式会社/ })).toHaveTextContent("3,214,887");
    fireEvent.click(within(panel).getByRole("img").querySelector("rect[fill=\"transparent\"]")!);
    expect(within(panel).getByLabelText("参照年度")).toHaveValue("2014");
    expect(within(getTable("人件費（百万円）", 7)).getByRole("row", { name: /ソフトバンク株式会社/ })).toHaveTextContent("データなし");
  } finally {
    vi.unstubAllGlobals();
  }
});

it("links to compare from home and company pages with the updated label", async () => {
  const { default: Home } = await import("@/app/page");
  const { default: CompanyPage } = await import("@/app/companies/[slug]/page");
  render(<Home />);
  expect(screen.getByRole("link", { name: /各社の4期MA・長期推移を比較/ })).toHaveAttribute("href", "/compare");
  cleanup();
  render(await CompanyPage({ params: Promise.resolve({ slug: "ntt" }) }));
  expect(screen.getByRole("link", { name: /各社の4期MA・長期推移を比較/ })).toHaveAttribute("href", "/compare");
});


it("switches long-term metric to operating income, excludes Rakuten from change-rate, and restores it in actuals", () => {
  render(<Compare />);
  fireEvent.click(screen.getByRole("radio", { name: "長期比較" }));
  const panel = () => screen.getByRole("tabpanel");
  fireEvent.click(annualMetric("営業利益"));
  expect(screen.getByRole("heading", { name: "営業利益" })).toBeInTheDocument();
  expect(panel()).toHaveTextContent(/楽天グループ（2015年度基準: 比較期間中に営業赤字があるため指数比較の対象外です）/);
  // reference year 2025 actuals include Rakuten signed value
  const refTable = () => within(panel()).getAllByRole("table").find((tb) => tb.querySelectorAll("tbody tr").length >= 3)!;
  expect(within(refTable()).getByRole("row", { name: /楽天グループ株式会社/ })).toHaveTextContent("14,382");
  expect(within(refTable()).getByRole("row", { name: /楽天グループ株式会社/ })).toHaveTextContent("2025年12月期");
  fireEvent.click(screen.getByRole("tab", { name: "指数比較" }));
  const chart = within(panel()).getByRole("img", { name: /営業利益指数/ });
  expect(chart.getAttribute("aria-label")).not.toContain("楽天");
  expect(within(refTable()).queryByRole("row", { name: /楽天グループ株式会社/ })).toBeNull();
  expect(within(refTable()).getByRole("row", { name: /NTT株式会社/ })).toBeInTheDocument();
  fireEvent.click(screen.getByRole("tab", { name: "実数比較" }));
  expect(within(refTable()).getByRole("row", { name: /楽天グループ株式会社/ })).toBeInTheDocument();
});

it("keeps scale line short and puts explanation in closed details at the end", () => {
  render(<Compare />);
  fireEvent.click(screen.getByRole("radio", { name: "長期比較" }));
  expect(screen.getByText("連結・年次実績（百万円）")).toBeInTheDocument();
  const summary = screen.getAllByText("比較対象について").at(-1)!;
  const details = summary.closest("details")!;
  expect(details.open).toBe(false);
  expect(details).toHaveTextContent("年度は期首の年です。3月決算の企業は4月〜翌3月、楽天は1〜12月です。");
  expect(details).toHaveTextContent("人件費は正の金額で表示し");
  expect(details).toHaveTextContent("2015年度＝100。各社の人件費が基準年度から10%増えると指数110");
  fireEvent.click(summary);
  expect(details.open).toBe(true);
  fireEvent.click(summary);
  expect(details.open).toBe(false);
});

it("keeps empty selection across metric change and restores with add-all; reference year is kept", () => {
  render(<Compare />);
  fireEvent.click(screen.getByRole("radio", { name: "長期比較" }));
  const panel = () => screen.getByRole("tabpanel");
  fireEvent.change(within(panel()).getByLabelText("参照年度"), { target: { value: "2020" } });
  fireEvent.click(within(annualRegion()).getByRole("button", { name: "全削除" }));
  expect(within(panel()).getByText("比較する企業を選んでください。")).toBeInTheDocument();
  fireEvent.click(annualMetric("営業費用"));
  expect(within(panel()).getByText("比較する企業を選んでください。")).toBeInTheDocument();
  expect(screen.getAllByText("比較対象について").length).toBeGreaterThan(0);
  fireEvent.click(within(annualRegion()).getByRole("button", { name: "全追加" }));
  expect(within(panel()).getByLabelText("参照年度")).toHaveValue("2020");
  expect(within(panel()).getByText(/営業費用は「売上高・営業収益 − 営業利益」の算式で算出した差額/)).toBeInTheDocument();
});

it("switches annual metric personnel to attributable to revenue and back, keeping mode and reference year", () => {
  render(<Compare />);
  fireEvent.click(screen.getByRole("radio", { name: "長期比較" }));
  const panel = () => screen.getByRole("tabpanel");
  // metric radios are always visible, in plan order, company picker closed
  const radios = within(annualRegion()).getAllByRole("radio");
  expect(radios.map((r) => r.getAttribute("aria-label"))).toEqual([
    "売上高・営業収益", "営業利益", "親会社帰属利益", "営業費用", "設備投資額", "人件費",
    "ROIC（概算）", "純利益率", "ネットデット/EBITDA",
  ]);
  fireEvent.change(within(panel()).getByLabelText("参照年度"), { target: { value: "2020" } });
  fireEvent.click(annualMetric("親会社帰属利益"));
  expect(screen.getByRole("heading", { name: "親会社帰属利益" })).toBeInTheDocument();
  expect(within(panel()).getByLabelText("参照年度")).toHaveValue("2020");
  expect(panel()).toHaveTextContent(/楽天グループ（2015年度基準: 比較期間中に親会社帰属損失があるため指数比較の対象外です）/);
  expect(panel()).not.toHaveTextContent("営業赤字");
  const refRow = within(panel()).getAllByRole("table").find((tb) => tb.querySelectorAll("tbody tr").length === 7)!;
  expect(within(refRow).getByRole("row", { name: /楽天グループ株式会社/ })).toHaveTextContent("-114,199");
  fireEvent.click(screen.getByRole("tab", { name: "指数比較" }));
  expect(within(panel()).getByRole("img").getAttribute("aria-label")).not.toContain("楽天");
  fireEvent.click(annualMetric("売上高・営業収益"));
  expect(screen.getByRole("tab", { name: "指数比較", selected: true })).toBeInTheDocument();
  expect(within(panel()).getByLabelText("参照年度")).toHaveValue("2020");
  fireEvent.click(annualMetric("親会社帰属利益"));
  expect(screen.getByRole("heading", { name: "親会社帰属利益" })).toBeInTheDocument();
  fireEvent.click(screen.getByRole("tab", { name: "実数比較" }));
  expect(within(panel()).getByRole("img").getAttribute("aria-label")).toContain("楽天");
});

it("searches by ticker and removes only that company in annual picker", () => {
  render(<Compare />);
  fireEvent.click(screen.getByRole("radio", { name: "長期比較" }));
  fireEvent.click(within(annualRegion()).getByText(/企業を選ぶ（7社）/));
  fireEvent.change(within(annualRegion()).getByLabelText("企業名・証券コード"), { target: { value: "9433" } });
  fireEvent.click(within(annualRegion()).getByRole("checkbox", { name: /KDDI株式会社/ }));
  const panel = screen.getByRole("tabpanel");
  expect(within(panel).getByRole("img").querySelectorAll("path[stroke]")).toHaveLength(6);
  expect(within(panel).getByRole("img").getAttribute("aria-label")).not.toContain("KDDI");
  // manual removal does not restore on metric round-trip
  fireEvent.click(annualMetric("営業利益"));
  fireEvent.click(annualMetric("人件費"));
  expect(within(screen.getByRole("tabpanel")).getByRole("img").getAttribute("aria-label")).not.toContain("KDDI");
});

it("長期の指標シート", () => {
  vi.stubGlobal("matchMedia", () => ({
    matches: true,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
  try {
    render(<Compare />);
    fireEvent.click(screen.getByRole("radio", { name: "長期比較" }));
    const region = annualRegion();
    region.querySelectorAll("dialog").forEach((d) => {
      const dialog = d as HTMLDialogElement;
      dialog.showModal = () => { dialog.open = true; };
      dialog.close = () => { dialog.open = false; fireEvent(dialog, new Event("close")); };
    });
    const panel = () => within(region).getByRole("tabpanel");
    expect(within(panel()).getByLabelText("参照年度")).toHaveValue("2025");
    fireEvent.change(within(panel()).getByLabelText("参照年度"), { target: { value: "2020" } });
    fireEvent.click(within(region).getByRole("button", { name: "人件費" }));
    const sheet = within(region).getByRole("dialog", { name: "指標を選ぶ" });
    expect(within(sheet).getAllByRole("button").filter((b) => b.textContent !== "閉じる")).toHaveLength(9);
    fireEvent.click(within(sheet).getByRole("button", { name: /^親会社帰属利益/ }));
    expect((sheet as HTMLDialogElement).open).toBe(false);
    const chart = within(panel()).getByRole("img");
    expect(within(chart).getByText("-5,000億")).toHaveAttribute("textLength", "44");
    expect(within(region).getByRole("button", { name: "親会社帰属利益" })).toBeInTheDocument();
    expect(within(panel()).getByLabelText("参照年度")).toHaveValue("2020");
    const refTable = () => within(panel()).getAllByRole("table").find((tb) => tb.querySelectorAll("tbody tr").length >= 3)!;
    expect(within(refTable()).getByRole("row", { name: /楽天グループ株式会社/ })).toHaveTextContent("-114,199");
    fireEvent.click(within(region).getByRole("tab", { name: "指数比較" }));
    expect(within(panel()).getByRole("img").getAttribute("aria-label")).not.toContain("楽天");
    expect(within(panel()).getByText(/楽天グループ（2015年度基準: 比較期間中に親会社帰属損失があるため指数比較の対象外です）/)).toBeInTheDocument();
    fireEvent.click(within(region).getByRole("tab", { name: "実数比較" }));
    expect(within(refTable()).getByRole("row", { name: /楽天グループ株式会社/ })).toBeInTheDocument();
  } finally {
    vi.unstubAllGlobals();
  }
});

it("PCでは指標ラジオが常設でスマホ用見出しボタンがない", () => {
  render(<Compare />);
  const region = screen.getByRole("region", { name: "4期MA比較" });
  expect(within(region).getByRole("radio", { name: "売上高・営業収益" })).toBeChecked();
  expect(within(region).queryByRole("button", { name: "売上高・営業収益" })).toBeNull();
  fireEvent.click(screen.getByRole("radio", { name: "長期比較" }));
  expect(annualMetric("人件費")).toBeChecked();
  expect(within(annualRegion()).queryByRole("button", { name: "人件費" })).toBeNull();
});

it("長期の注釈は図の下", () => {
  vi.stubGlobal("matchMedia", () => ({
    matches: true,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
  try {
    render(<Compare />);
    fireEvent.click(screen.getByRole("radio", { name: "長期比較" }));
    const region = annualRegion();
    region.querySelectorAll("dialog").forEach((d) => {
      const dialog = d as HTMLDialogElement;
      dialog.showModal = () => { dialog.open = true; };
      dialog.close = () => { dialog.open = false; fireEvent(dialog, new Event("close")); };
    });
    fireEvent.click(within(region).getByRole("button", { name: "人件費" }));
    fireEvent.click(within(within(region).getByRole("dialog", { name: "指標を選ぶ" })).getByRole("button", { name: /^営業利益/ }));
    fireEvent.click(within(region).getByRole("tab", { name: "指数比較" }));
    const panel = within(region).getByRole("tabpanel");
    const img = within(panel).getByRole("img");
    const note = within(panel).getByRole("note", { name: "比較対象の注記" });
    expect(note).toHaveTextContent(/楽天グループ（2015年度基準: 比較期間中に営業赤字があるため指数比較の対象外です）/);
    expect(note.textContent?.match(/対象外です/g)).toHaveLength(1);
    expect(note).toHaveTextContent(/実数比較で確認できます/);
    expect(Boolean(img.compareDocumentPosition(note) & Node.DOCUMENT_POSITION_FOLLOWING)).toBe(true);
    expect(Boolean(note.compareDocumentPosition(within(panel).getByLabelText("参照年度")) & Node.DOCUMENT_POSITION_FOLLOWING)).toBe(true);
    const legend = within(panel).getByRole("list", { name: "グラフの凡例" });
    expect(within(legend).getAllByRole("listitem").map((li) => li.textContent?.trim())).toEqual(["NTT", "KDDI", "ソフトバンク", "日立製作所（調整後営業利益）", "日本電気", "富士通"]);
    expect(within(legend).queryByRole("button")).toBeNull();
    fireEvent.click(within(region).getByRole("tab", { name: "実数比較" }));
    const note2 = within(panel).getByRole("note", { name: "比較対象の注記" });
    expect(note2).toHaveTextContent(/営業赤字があるため指数比較の対象外です/);
    expect(note2).not.toHaveTextContent(/実数比較で確認できます/);
    const legend4 = within(panel).getByRole("list", { name: "グラフの凡例" });
    expect(within(legend4).getAllByRole("listitem").map((li) => li.textContent?.trim())).toEqual(["NTT", "楽天グループ", "KDDI", "ソフトバンク", "日立製作所（調整後営業利益）", "日本電気", "富士通"]);
    fireEvent.click(within(region).getByRole("button", { name: "営業利益" }));
    fireEvent.click(within(within(region).getByRole("dialog", { name: "指標を選ぶ" })).getByRole("button", { name: /^親会社帰属利益/ }));
    const note3 = within(panel).getByRole("note", { name: "比較対象の注記" });
    expect(note3).toHaveTextContent(/親会社帰属損失があるため指数比較の対象外です/);
    expect(note3).not.toHaveTextContent(/営業赤字/);
  } finally {
    vi.unstubAllGlobals();
  }
});

it("長期で対象外企業だけ選択時は空状態の下に理由を残す", () => {
  render(<Compare />);
  fireEvent.click(screen.getByRole("radio", { name: "長期比較" }));
  fireEvent.click(annualMetric("営業利益"));
  fireEvent.click(within(annualRegion()).getByText(/企業を選ぶ（7社）/));
  fireEvent.click(within(annualRegion()).getByRole("button", { name: "全削除" }));
  fireEvent.change(within(annualRegion()).getByLabelText("企業名・証券コード"), { target: { value: "4755" } });
  fireEvent.click(within(annualRegion()).getByRole("checkbox", { name: /楽天/ }));
  fireEvent.click(screen.getByRole("tab", { name: "指数比較" }));
  const panel = screen.getByRole("tabpanel");
  expect(within(panel).queryByRole("img")).toBeNull();
  const empty = within(panel).getByText(/選択中の企業は指数比較の対象外です/);
  const note = within(panel).getByRole("note", { name: "比較対象の注記" });
  expect(note).toHaveTextContent(/楽天グループ（2015年度基準:/);
  expect(Boolean(empty.compareDocumentPosition(note) & Node.DOCUMENT_POSITION_FOLLOWING)).toBe(true);
  expect(panel.textContent?.match(/実数比較で確認できます/g)).toHaveLength(1);
  fireEvent.click(screen.getByRole("tab", { name: "実数比較" }));
  expect(within(panel).getByRole("img").getAttribute("aria-label")).toContain("楽天");
});

it("shows ratio metrics with units in MA and annual comparison", () => {
  render(<Compare />);
  const maRegion = screen.getByRole("region", { name: "4期MA比較" });
  const maRadios = within(maRegion).getAllByRole("radio");
  expect(maRadios.map((r) => r.getAttribute("aria-label"))).toEqual([
    "売上高・営業収益", "営業利益", "親会社帰属利益", "営業費用", "設備投資額",
    "EBITDA", "EBITDA算出用の減価償却費等", "ROIC（概算）", "純利益率", "ネットデット/EBITDA",
  ]);
  fireEvent.click(within(maRegion).getByRole("radio", { name: "ネットデット/EBITDA" }));
  expect(within(maRegion).getByText(/ネットキャッシュです/)).toBeInTheDocument();
  expect(within(maRegion).getAllByText("4期移動平均（倍）").length).toBeGreaterThan(0);
  fireEvent.click(screen.getByRole("radio", { name: "長期比較" }));
  fireEvent.click(annualMetric("ROIC（概算）"));
  const panel = screen.getByRole("tabpanel");
  expect(within(panel).getByText(/仮定税率30%/)).toBeInTheDocument();
  expect(within(panel).getAllByText("連結・年次実績（%）").length).toBeGreaterThan(0);
  fireEvent.click(annualMetric("ネットデット/EBITDA"));
  expect(within(panel).getAllByText("連結・年次実績（倍）").length).toBeGreaterThan(0);
});

function annualPlot(metric: string, value: number, mode: "value" | "index" = "value", compact = false) {
  const rows = styleRows([{
    id: "ntt", slug: "ntt", name: "NTT",
    points: [{ value: 200, index: 100 }, { value, index: 102 }],
  }]);
  return (
    <AnnualChart
      metric={metric} rows={rows} years={[2024, 2025]} baseYear={2024}
      mode={mode} compact={compact} current={1} select={() => {}}
    />
  );
}

it("スマホの長期比較は切替先の目盛りに合わせて幅を広げ、補間中の年度位置を固定する", () => {
  vi.stubGlobal("matchMedia", () => ({ matches: false }));
  vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
  try {
    const { rerender } = render(annualPlot("operatingIncome", -1_000_000, "value", true));
    const chart = screen.getByRole("img");
    const firstYearX = () => Number(within(chart).getByText("2024").getAttribute("x"));
    const before = firstYearX();
    rerender(annualPlot("personnel", 3_500_000, "value", true));
    const after = firstYearX();
    expect(after).toBeLessThan(before);
    expect(within(chart).getByText("-5,000億")).toHaveAttribute("textLength", String(after - 12));
    act(() => vi.advanceTimersByTime(288));
    expect(firstYearX()).toBe(after);
    act(() => vi.advanceTimersByTime(192));
    expect(firstYearX()).toBe(after);
    expect(within(chart).getByText("3兆")).toBeInTheDocument();
  } finally {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  }
});

it("長期比較は同じ数値の目盛りとグリッドをデータ点と一緒に移動させる", () => {
  vi.stubGlobal("matchMedia", () => ({ matches: false }));
  vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
  try {
    const { rerender } = render(annualPlot("personnel", 360));
    const chart = screen.getByRole("img");
    const tick = within(chart).getByText("200");
    const grid = tick.parentElement!.querySelector("line")!;
    const y = () => Number(grid.getAttribute("y1"));
    const start = y();
    rerender(annualPlot("operatingRevenue", 760));
    act(() => vi.advanceTimersByTime(144));
    expect(y()).toBe(start);
    act(() => vi.advanceTimersByTime(144));
    expect(tick).toBeInTheDocument();
    expect(tick).toHaveTextContent(/^200$/);
    expect(y()).toBeGreaterThan(start);
    expect(Number(tick.getAttribute("y"))).toBeCloseTo(y() + 5);
    expect(chart.querySelector("path[transform]")!.getAttribute("transform")).toContain(` ${y()})`);
    const middle = y();
    act(() => vi.advanceTimersByTime(192));
    expect(y()).toBeGreaterThan(middle);
    expect(tick).toBeInTheDocument();

    rerender(annualPlot("operatingRevenue", 760, "index"));
    expect(within(chart).getByText("100")).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(480));
    expect(within(chart).queryByText("0")).toBeNull();
    expect(within(chart).getAllByText("100")).toHaveLength(1);
    expect(chart.querySelectorAll("g > line").length).toBeGreaterThan(2);
  } finally {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  }
});

it("長期でも日立の調整後営業利益を定義差注記付きで出し、外すと注記も消える", () => {
  render(<Compare />);
  fireEvent.click(screen.getByRole("radio", { name: "長期比較" }));
  fireEvent.click(annualMetric("営業利益"));
  const panel = within(annualRegion()).getByRole("tabpanel");
  expect(within(panel).getByRole("note", { name: "日立の指標注記" })).toHaveTextContent(
    "日立製作所は会社公表の調整後営業利益を使用しています。他社の営業利益とは定義が異なります。",
  );
  // 参照年度表・全期間表・定義と出典にも指標名が出る。
  expect(within(panel).getAllByRole("rowheader", { name: /日立製作所（調整後営業利益）/ }).length).toBeGreaterThanOrEqual(1);
  expect(within(panel).getAllByRole("columnheader", { name: /日立製作所（調整後営業利益）/ }).length).toBeGreaterThanOrEqual(1);
  expect(within(panel).getAllByText(/株式会社日立製作所（調整後営業利益）/).length).toBeGreaterThan(0);
  fireEvent.click(within(annualRegion()).getByText(/企業を選ぶ（\d+社）/));
  fireEvent.click(within(annualRegion()).getByRole("checkbox", { name: /日立製作所/ }));
  expect(within(panel).queryByRole("note", { name: "日立の指標注記" })).toBeNull();
  expect(within(annualRegion()).queryByText(/日立製作所は会社公表の調整後営業利益を使用し/)).toBeNull();
  fireEvent.click(within(annualRegion()).getByRole("checkbox", { name: /日立製作所/ }));
  expect(within(panel).getByRole("note", { name: "日立の指標注記" })).toBeInTheDocument();
  fireEvent.click(within(annualRegion()).getByRole("tab", { name: "指数比較" }));
  expect(within(panel).getByRole("note", { name: "日立の指標注記" })).toBeInTheDocument();
  fireEvent.change(within(panel).getByLabelText("参照年度"), { target: { value: "2015" } });
  expect(within(panel).getAllByRole("rowheader", { name: /日立製作所（調整後営業利益）/ }).length).toBeGreaterThanOrEqual(1);
  fireEvent.click(annualMetric("売上高・営業収益"));
  expect(within(panel).queryByRole("note", { name: "日立の指標注記" })).toBeNull();
});

it("前後の年度に移動して日立の費用と概算ROICの定義を確認できる", () => {
  render(<Compare />);
  fireEvent.click(screen.getByRole("radio", { name: "長期比較" }));
  fireEvent.click(annualMetric("営業費用"));
  const panel = within(annualRegion());
  const next = panel.getByRole("button", { name: "次の年度" });
  expect(next).toBeDisabled();
  fireEvent.click(panel.getByRole("button", { name: "前の年度" }));
  expect(panel.getByLabelText("参照年度")).toHaveValue("2024");
  fireEvent.click(next);
  expect(panel.getByLabelText("参照年度")).toHaveValue("2025");
  expect(panel.getByRole("note", { name: "日立の指標注記" })).toHaveTextContent("日立製作所の営業費用は売上原価と販管費の合計です。");
  fireEvent.click(annualMetric("ROIC（概算）"));
  expect(panel.getByRole("note", { name: "日立の指標注記" })).toHaveTextContent("日立製作所のROICは、調整後営業利益を使った当サイトの概算で、会社公表ROICとは異なります。");
  expect(panel.getAllByText(/調整後営業利益ベース/).length).toBeGreaterThan(0);
  fireEvent.click(annualMetric("人件費"));
  expect(panel.queryByRole("note", { name: "日立の指標注記" })).toBeNull();
});

it("長期比較で企業の組を切り替え、検索中は結果だけを操作できる", () => {
  render(<Compare />);
  fireEvent.click(screen.getByRole("radio", { name: "長期比較" }));
  const view = within(annualRegion());
  fireEvent.click(view.getByText("企業を選ぶ（7社）"));
  expect(view.getByRole("button", { name: "全追加" })).toBeDisabled();
  fireEvent.click(view.getByRole("button", { name: "日立・NEC・富士通のみ" }));
  expect(view.getAllByRole("checkbox", { checked: true })).toHaveLength(3);
  expect(view.getByRole("img")).toHaveAccessibleName(/日立製作所.*日本電気.*富士通/);
  const search = view.getByRole("searchbox");
  fireEvent.change(search, { target: { value: "ＮＥＣ" } });
  expect(view.queryByRole("button", { name: /社のみ|富士通のみ/ })).toBeNull();
  expect(view.getByRole("status", { name: "企業の検索結果" })).toHaveTextContent("検索結果の1社が対象");
  fireEvent.click(view.getByRole("button", { name: "全削除" }));
  expect(view.getByRole("button", { name: "全削除" })).toBeDisabled();
  fireEvent.change(search, { target: { value: "" } });
  expect(view.getAllByRole("checkbox", { checked: true })).toHaveLength(2);
  fireEvent.click(view.getByRole("button", { name: "通信4社のみ" }));
  expect(view.getByRole("img")).toHaveAccessibleName(/NTT.*楽天.*KDDI.*ソフトバンク/);
});
