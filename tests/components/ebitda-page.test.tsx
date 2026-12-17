import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import CompanyPage from "@/app/companies/[slug]/page";
import { ebitdaSeries } from "@/lib/data/companies/ebitda";

const cases = [
  { slug: "ntt", label: "EBITDA", latest: "819,500", definition: "使用権資産" },
  { slug: "rakuten", label: "EBITDA", latest: "123,497", definition: "Non-GAAP営業利益" },
  { slug: "kddi", label: "調整後EBITDA", latest: "494,026", definition: "調整後営業利益" },
  { slug: "softbank", label: "調整後EBITDA", latest: "557,000", definition: "株式報酬費用" },
] as const;

describe("各社のEBITDAグラフ", () => {
  it.each(cases)("$slug の数値、定義、出典と4期MA切り替えを表示する", async ({ slug, label, latest, definition }) => {
    const { container } = render(await CompanyPage({ params: Promise.resolve({ slug }) }));
    const figure = screen.getByRole("heading", { name: label, level: 3 }).closest("figure")!;
    expect(within(figure).getByRole("table", { name: new RegExp(`${label}の四半期別業績`) })).toHaveTextContent(latest);
    expect(figure.parentElement).toHaveTextContent(definition);
    for (const source of ebitdaSeries[slug].series[0].sources ?? []) {
      expect(container.querySelector(`a[href="${source.url}"]`)).not.toBeNull();
    }
    fireEvent.click(within(figure).getByRole("tab", { name: "4期MA" }));
    expect(within(figure).getByRole("table", { name: new RegExp(`${label}の4期移動平均`) })).toBeInTheDocument();
  });
});
