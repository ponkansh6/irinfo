import { fireEvent, render, screen, within } from "@testing-library/react";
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
    const navigation = screen.getByRole("navigation", { name: "ページ内目次" });
    expect(within(navigation).getByRole("link", { name: "投下資本" })).toHaveAttribute(
      "href",
      "#capital-quarterly-heading",
    );
    expect(
      screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent),
    ).toEqual(["業績グラフ", "当期の見解とトピック"]);
    expect(screen.getAllByRole("table")).toHaveLength(18);
    expect(screen.getByRole("heading", { name: "投下資本の内訳（ROIC用）", level: 3 })).toBeInTheDocument();
    expect(screen.getByRole("table", { name: /有利子負債の四半期別業績/ })).toHaveTextContent("5,097,737");
    expect(screen.getByRole("table", { name: /自己資本（ROIC用）の四半期別業績/ })).toHaveTextContent("852,580");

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

  it("楽天の投下資本グラフに金融事業を含む定義と出典を表示する", async () => {
    const { container } = render(
      await CompanyPage({ params: Promise.resolve({ slug: "rakuten" }) }),
    );
    const capitalSection = container.querySelector<HTMLElement>("#capital-quarterly-heading")?.parentElement?.parentElement;

    expect(capitalSection).toBeInTheDocument();
    expect(capitalSection).toHaveTextContent("2024年12月期Q1〜2026年12月期Q3の各四半期末残高");
    expect(capitalSection).toHaveTextContent("銀行事業の借入金");
    expect(capitalSection).toHaveTextContent("銀行預金、証券事業の金融負債、その他の金融負債、リース負債は含みません");
    const sourceDetails = Array.from(container.querySelectorAll("details")).find(
      (details) => details.querySelector("summary")?.textContent === "出典",
    );
    expect(sourceDetails).toBeInTheDocument();
    fireEvent.click(sourceDetails?.querySelector("summary") as HTMLElement);
    const firstCapitalSource = within(sourceDetails as HTMLElement)
      .getAllByRole("link")
      .find((link) => link.getAttribute("href") === "https://corp.rakuten.co.jp/investors/assets/doc/documents/24Q1tanshin_J.pdf");
    expect(firstCapitalSource).toBeInTheDocument();
    expect(firstCapitalSource).toHaveTextContent("2024年12月期 第1四半期決算短信");
    expect(
      within(sourceDetails as HTMLElement).getAllByRole("link").filter(
        (link) => link.getAttribute("href") === "https://corp.rakuten.co.jp/investors/assets/doc/documents/24Q1tanshin_J.pdf",
      ),
    ).toHaveLength(1);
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
