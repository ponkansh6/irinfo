import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import CompanyPage, { generateStaticParams } from "@/app/companies/[slug]/page";
import Home from "@/app/page";
import { rakutenPresentation } from "@/lib/data/companies/rakuten";

describe("CompanyPage（楽天）", () => {
  it("静的パラメータに ntt と rakuten が含まれる", () => {
    expect(generateStaticParams()).toEqual([{ slug: "ntt" }, { slug: "rakuten" }]);
  });

  it("楽天の決算概要と見解セクションを表示し、NTTの情報を含まない", async () => {
    const { container } = render(
      await CompanyPage({ params: Promise.resolve({ slug: "rakuten" }) }),
    );

    expect(screen.getByRole("heading", { level: 1 }).textContent).toContain("楽天グループ株式会社");
    expect(screen.getByRole("heading", { level: 1 }).textContent).toContain("2026年12月期 第3四半期");
    expect(container.textContent).toContain("証券コード: 4755");
    expect(
      screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent),
    ).toEqual(["業績グラフ", "当期の見解とトピック"]);
    expect(screen.getAllByRole("table")).toHaveLength(16);

    expect(container.textContent).not.toContain("フィンテック再編が10月1日に完了");
    expect(container.textContent).not.toContain("金融損益");
    expect(container.textContent).not.toContain("税金費用");
    expect(screen.getAllByText(rakutenPresentation.title).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByRole("link", { name: "公式資料を開く（PDF）" })).toHaveAttribute(
      "href",
      rakutenPresentation.documentUrl,
    );

    expect(container.textContent).not.toContain("NTT株式会社");
    expect(container.textContent).not.toContain("9432");
    for (const link of container.querySelectorAll("a")) {
      expect(link.getAttribute("href") ?? "").not.toContain("group.ntt");
    }
  });
});

describe("Home（企業一覧）", () => {
  it("NTTと楽天の両社を掲載する", () => {
    render(<Home />);
    expect(screen.getByText("楽天グループ株式会社")).toBeInTheDocument();
    expect(screen.getByText("NTT株式会社")).toBeInTheDocument();
    expect(
      screen.getByRole("link", {
        name: "楽天グループ株式会社 2026年12月期 第3四半期の決算概要を見る",
      }),
    ).toHaveAttribute("href", "/companies/rakuten");
  });
});
