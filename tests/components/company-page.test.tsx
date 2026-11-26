import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import CompanyPage from "@/app/companies/[slug]/page";
import { nttPresentation } from "@/lib/data/companies/ntt";

describe("CompanyPage", () => {
  it("shows the earnings summary, presentation and comparison sections", async () => {
    render(await CompanyPage({ params: Promise.resolve({ slug: "ntt" }) }));

    expect(
      screen
        .getAllByRole("heading", { level: 2 })
        .map((heading) => heading.textContent),
    ).toEqual([
      "決算概要",
      "決算プレゼンテーション",
      "前期と当期の決算プレゼンテーション比較",
    ]);
    expect(screen.queryByText("通期業績予想")).toBeNull();
    expect(screen.queryByText("配当")).toBeNull();
    expect(screen.getAllByRole("table")).toHaveLength(3);

    expect(
      screen.getByRole("heading", { name: "決算プレゼンテーション", level: 2 }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: nttPresentation.title, level: 3 }),
    ).toBeInTheDocument();
    for (const point of nttPresentation.summaryPoints) {
      expect(screen.getByText(point.text)).toBeInTheDocument();
    }
    expect(
      screen.getByRole("link", { name: "公式資料を開く（PDF）" }),
    ).toHaveAttribute("href", nttPresentation.documentUrl);
  });
});
