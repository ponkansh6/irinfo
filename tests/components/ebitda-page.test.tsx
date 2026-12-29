import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import CompanyPage from "@/app/companies/[slug]/page";
import { ebitdaSeries } from "@/lib/data/companies/ebitda";

const cases = [
  { slug: "ntt", label: "EBITDA", latest: "819,500", first: "815,300", definition: "使用権資産" },
  { slug: "rakuten", label: "EBITDA", latest: "123,497", first: "52,766", definition: "Non-GAAP営業利益" },
  { slug: "kddi", label: "EBITDA（2025年度以降は調整後）", latest: "494,026", first: "445,208", definition: "2024年度は過年度訂正後のEBITDA" },
  { slug: "softbank", label: "調整後EBITDA", latest: "557,000", first: "460,600", definition: "株式報酬費用" },
] as const;

describe("各社のEBITDAグラフ", () => {
  it.each(cases)("$slug の数値、定義、出典と4期MA切り替えを表示する", async ({ slug, label, latest, first, definition }) => {
    const { container } = render(await CompanyPage({ params: Promise.resolve({ slug }) }));
    const figure = screen.getByRole("heading", { name: label, level: 3 }).closest("figure")!;
    const quarterly = within(figure).getByRole("table", { name: (name) => name.startsWith(`${label}の四半期別業績`) });
    expect(quarterly).toHaveTextContent(first);
    expect(quarterly).toHaveTextContent(latest);
    const toggle = within(figure).getByText("EBITDAの定義");
    const definitionText = within(figure).getByText((text) => text.includes(definition), { selector: "details p" });
    expect(definitionText).not.toBeVisible();
    fireEvent.click(toggle);
    expect(definitionText).toBeVisible();
    fireEvent.click(toggle);
    expect(definitionText).not.toBeVisible();
    if (slug === "kddi") expect(figure.parentElement).toHaveTextContent("2025年度Q1〜Q3の4期MAは両方の指標を含みます");
    for (const source of ebitdaSeries[slug].series[0].sources ?? []) {
      expect(container.querySelector(`a[href="${source.url}"]`)).not.toBeNull();
    }
    fireEvent.click(within(figure).getByRole("tab", { name: "4期MA" }));
    expect(within(figure).getByRole("table", { name: (name) => name.startsWith(`${label}の4期移動平均`) })).toBeInTheDocument();
  });
});
