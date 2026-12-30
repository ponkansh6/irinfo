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
