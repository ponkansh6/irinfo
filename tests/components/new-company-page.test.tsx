import { fireEvent, render, screen, within } from "@testing-library/react";
import { expect, it } from "vitest";
import CompanyPage, { generateStaticParams } from "@/app/companies/[slug]/page";

it.each([
  ["hitachi", "日立製作所", "2,904,442"],
  ["nec", "日本電気", "934,083"],
  ["fujitsu", "富士通", "846,981"],
])("%sの詳細は単独四半期と企業固有の見解を表示する", async (slug, name, q2) => {
  const { container } = render(await CompanyPage({ params: Promise.resolve({ slug }) }));
  expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(name);
  expect(container).toHaveTextContent(q2);
  expect(container.querySelector("#segment-composition-heading")).toBeInTheDocument();
  expect(container.querySelector("#segment-quarterly-heading")).toBeInTheDocument();
  expect(container.querySelector("#presentation-comparison-heading")).toBeInTheDocument();
  if (slug === "hitachi" || slug === "nec") {
    expect(container.querySelector("#capital-quarterly-heading")).toBeInTheDocument();
    expect(container.querySelector("#capital-debt-chart")).toBeInTheDocument();
  }
  expect(generateStaticParams()).toContainEqual({ slug });
  for (const link of screen.getByRole("navigation", { name: "ページ内目次" }).querySelectorAll("a")) {
    const id = link.getAttribute("href")?.slice(1);
    expect(id && container.querySelectorAll(`[id="${id}"]`)).toHaveLength(1);
  }
});

it.each([
  ["hitachi", "前年の空調合弁売却益と受取配当金の反動", "hitachi.com"],
  ["nec", "CSGの連結範囲", "nec"],
  ["fujitsu", "前年の売却益の反動", "fujitsu"],
])("%sは営業費用・金融税・見解の論点と自社出典を表示する", async (slug, heading, host) => {
  const { container } = render(await CompanyPage({ params: Promise.resolve({ slug }) }));
  expect(container.querySelector("#expense-quarterly-heading")).toBeInTheDocument();
  expect(container.querySelector("#earnings-adjustment-quarterly-heading")).toBeInTheDocument();
  expect(screen.getByRole("heading", { level: 5, name: heading })).toBeInTheDocument();
  const section = container.querySelector("#presentation-comparison-heading")?.closest("section")!;
  const hrefs = [...section.querySelectorAll("a")].map((link) => link.getAttribute("href") ?? "");
  expect(hrefs.length).toBeGreaterThan(0);
  expect(hrefs.every((href) => href.includes(host))).toBe(true);
  // 人件費の四半期グラフは作らない（年額のみ）
  expect(screen.queryByRole("heading", { level: 3, name: "人件費" })).toBeNull();
});

it("日立は調整後営業利益グラフと10%以上の事業別利益だけを表示し、構成表は全区分を残す", async () => {
  const { container } = render(await CompanyPage({ params: Promise.resolve({ slug: "hitachi" }) }));
  const adjusted = container.querySelector("#adjustedOperatingIncome-chart")!;
  expect(adjusted).toBeInTheDocument();
  expect(adjusted.textContent).toContain("348,900");
  fireEvent.click(within(adjusted as HTMLElement).getByRole("tab", { name: "4期MA" }));
  expect(adjusted.textContent).toContain("333,550");
  for (const key of ["digital", "energy", "mobility", "connective"]) {
    expect(container.querySelector(`#hitachi-segment-${key}-chart`)).toBeInTheDocument();
  }
  expect(container.querySelector("#hitachi-segment-other-chart")).toBeNull();
  expect(container.querySelector("#hitachi-segment-corporate-chart")).toBeNull();
  expect(container.textContent).toContain("その他");
  expect(container.textContent).toContain("全社及び消去");
  expect(screen.getAllByText("事業内容・主な構成企業")).toHaveLength(4);
  expect(screen.getByRole("heading", { level: 3, name: /セグメント別Adjusted EBITA（売上高10%以上）/ })).toBeInTheDocument();
});

it.each([
  ["nec", ["itServices", "socialInfrastructure"], ["other", "adjustments"], 2],
  ["fujitsu", ["services", "hardware"], ["ubiquitous", "corporate"], 2],
])("%sは10%未満の事業グラフを出さず構成表に残す", async (slug, shown, hidden, overviews) => {
  const { container } = render(await CompanyPage({ params: Promise.resolve({ slug }) }));
  for (const key of shown as string[]) expect(container.querySelector(`#${slug}-segment-${key}-chart`)).toBeInTheDocument();
  for (const key of hidden as string[]) expect(container.querySelector(`#${slug}-segment-${key}-chart`)).toBeNull();
  expect(screen.getAllByText("事業内容・主な構成企業")).toHaveLength(overviews as number);
  expect(container.querySelector("#segment-composition-heading")?.closest("section")?.textContent).toMatch(/その他|ユビキタス|消去/);
});


it("日立のサマリーと四半期グラフは売上収益・調整後営業利益・親会社帰属利益の順に並ぶ", async () => {
  const { container } = render(await CompanyPage({ params: Promise.resolve({ slug: "hitachi" }) }));
  const snapshot = screen.getByRole("region", { name: "業績サマリー" });
  expect([...snapshot.querySelectorAll("dt")].map((dt) => dt.textContent?.trim()))
    .toEqual(["売上収益", "調整後営業利益", "親会社帰属利益"]);
  expect(within(snapshot).getByRole("link", { name: /調整後営業利益/ }))
    .toHaveAttribute("href", "#adjustedOperatingIncome-chart");
  expect(container.querySelectorAll("#adjustedOperatingIncome-chart")).toHaveLength(1);
  const figureIds = [...container.querySelectorAll("figure[id]")].map((figure) => figure.id);
  expect(figureIds.slice(0, 3)).toEqual([
    "operatingRevenue-chart",
    "adjustedOperatingIncome-chart",
    "netIncomeAttributableToOwners-chart",
  ]);
  const adjusted = container.querySelector("#adjustedOperatingIncome-chart")! as HTMLElement;
  expect(adjusted.textContent).toContain("348,900");
  fireEvent.click(within(adjusted).getByRole("tab", { name: "4期MA" }));
  expect(adjusted.textContent).toContain("333,550");
  fireEvent.click(within(adjusted).getByRole("tab", { name: /単独|四半期/ }));
  expect(adjusted.textContent).toContain("348,900");
  expect(adjusted.querySelectorAll("tbody tr")).toHaveLength(10);
});


it("日立の年間指標で調整後営業利益を選ぶと12期の実額・定義・出典に切り替わる", async () => {
  const { container } = render(await CompanyPage({ params: Promise.resolve({ slug: "hitachi" }) }));
  const section = container.querySelector("#annual-metrics-heading")?.closest("section")! as HTMLElement;
  const select = within(section).getByRole("combobox", { name: "指標" });
  const options = [...select.querySelectorAll("option")].map((option) => [option.value, option.textContent]);
  expect(options.slice(0, 2)).toEqual([
    ["operatingRevenue", "売上高・営業収益"],
    ["adjustedOperatingIncome", "調整後営業利益"],
  ]);
  expect(options.map(([value]) => value)).not.toContain("operatingIncome");
  fireEvent.change(select, { target: { value: "adjustedOperatingIncome" } });
  expect(within(section).getByRole("heading", { level: 3 })).toHaveTextContent("調整後営業利益");
  expect(section.querySelector("svg title")?.textContent).toContain("調整後営業利益の年間推移");
  const rows = [...section.querySelectorAll<HTMLTableRowElement>("tbody tr")];
  expect(rows).toHaveLength(12);
  expect(rows[0]?.textContent).toContain("2014年度");
  expect(rows[0]?.textContent).toContain("641,325百万円");
  expect(rows.at(-1)?.textContent).toContain("2025年度");
  expect(rows.at(-1)?.textContent).toContain("1,199,275百万円");
  expect(section.textContent).toContain("売上収益から売上原価と販売費及び一般管理費を控除した指標");
  expect(section.textContent).toContain("決算短信");
  fireEvent.change(select, { target: { value: "operatingExpenses" } });
  expect(within(section).getByRole("heading", { level: 3 })).toHaveTextContent("営業費用");
  expect(section.querySelector("tbody tr:last-child")).toHaveTextContent("9,387,506百万円");
  expect(section).toHaveTextContent("売上収益 − 調整後営業利益");
  // 別指標へ移って戻しても同じ系列になる
  fireEvent.change(select, { target: { value: "netIncomeAttributableToOwners" } });
  expect(within(section).getByRole("heading", { level: 3 })).toHaveTextContent("親会社帰属利益");
  fireEvent.change(select, { target: { value: "adjustedOperatingIncome" } });
  expect(section.querySelector("tbody tr")?.textContent).toContain("641,325百万円");
});


it("日立の対象2事業は4期MAで移管前後の区切りと範囲を示し、単独では消える", async () => {
  const { container } = render(await CompanyPage({ params: Promise.resolve({ slug: "hitachi" }) }));
  for (const [key, values] of [
    ["digital", ["95,425", "100,300", "103,550", "119,225"]],
    ["connective", ["85,525", "89,500", "89,950", "85,025"]],
  ] as const) {
    const chart = container.querySelector(`#hitachi-segment-${key}-chart`)! as HTMLElement;
    expect(chart.textContent).not.toContain("単独表示と集計範囲が異なります");
    fireEvent.click(within(chart).getByRole("tab", { name: "4期MA" }));
    expect(chart.textContent).toContain("2025年度Q3までは移管前、Q4からは移管後の事業範囲で計算しています");
    expect(chart.textContent).toContain("2025年度Q1〜Q3は単独表示と集計範囲が異なります");
    expect(chart.textContent).toContain("新区分・新定義（持分法損益を含まないAdjusted EBITA）の四半期値を会社資料で確認できていないため");
    expect(chart.querySelector("[data-scope-separator]" )).not.toBeNull();
    expect(chart.querySelector("svg desc")?.textContent).toContain("移管前");
    expect(chart.querySelector("svg desc")?.textContent).toContain("移管後");
    const rows = [...chart.querySelectorAll<HTMLTableRowElement>("tbody tr")];
    expect(rows.map((row) => row.textContent).join(" ")).toContain("2025年度 Q1（移管前）");
    expect(rows.map((row) => row.textContent).join(" ")).toContain("2025年度 Q4（移管後）");
    for (const value of values) expect(chart.textContent).toContain(value);
    fireEvent.click(within(chart).getByRole("tab", { name: "四半期" }));
    expect(chart.textContent).not.toContain("単独表示と集計範囲が異なります");
    expect(chart.querySelector("[data-scope-separator]" )).toBeNull();
  }
  // 対象外のエナジーには範囲注記を出さない
  const energy = container.querySelector("#hitachi-segment-energy-chart")! as HTMLElement;
  fireEvent.click(within(energy).getByRole("tab", { name: "4期MA" }));
  expect(energy.textContent).not.toContain("移管前");
});


it("日立ページは調整後営業利益とAdjusted EBITAの定義を数値の近くに示し、内部呼称を出さない", async () => {
  const { container } = render(await CompanyPage({ params: Promise.resolve({ slug: "hitachi" }) }));
  expect(container.textContent).toContain("日立は売上収益から売上原価と販売費及び一般管理費を引いた額を調整後営業利益として公表しています");
  expect(container.textContent).toContain("その他の収益・費用は、この後に反映されます");
  expect(container.textContent).toContain("Adjusted EBITAは、調整後営業利益に企業買収で生じた無形資産等の償却費を足し戻した指標です");
  expect(container.textContent).not.toContain("共通営業利益");
  expect(container.textContent).not.toContain("共通の営業利益");
  expect(container.textContent).not.toContain("境界をまたぐ4期MAは表示しません。日立");
});
