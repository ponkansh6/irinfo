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
    expect(within(navigation).getByRole("link", { name: "現金等" })).toHaveAttribute(
      "href",
      "#cash-quarterly-heading",
    );
    expect(
      screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent),
    ).toEqual(["業績サマリー", "業績グラフ", "当期の見解とトピック"]);
    expect(screen.getAllByRole("table")).toHaveLength(21);
    expect(screen.getByRole("heading", { name: "投下資本の内訳", level: 3 })).toBeInTheDocument();
    expect(screen.getByRole("table", { name: /有利子負債（金融事業を除く）の四半期別業績/ })).toHaveTextContent("1,764,668");
    expect(screen.getByRole("table", { name: /自己資本の四半期別業績/ })).toHaveTextContent("852,580");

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

  it("楽天の支払利息グラフに四半期単独額と4期移動平均を表示する", async () => {
    render(await CompanyPage({ params: Promise.resolve({ slug: "rakuten" }) }));

    const quarterlyTable = screen.getByRole("table", {
      name: /金融事業の支払利息の四半期別業績/,
    });
    expect(within(quarterlyTable).getByRole("row", { name: /2024年 Q1/ })).toHaveTextContent(/[−-]6,171百万円/);

    const interestTabs = within(
      screen.getByRole("tablist", { name: "金融事業の支払利息の表示方法" }),
    );
    fireEvent.click(interestTabs.getByRole("tab", { name: "4期MA" }));
    const movingAverageTable = screen.getByRole("table", {
      name: /金融事業の支払利息の4期移動平均/,
    });
    expect(within(movingAverageTable).getByRole("row", { name: /2024年 Q1/ })).toHaveTextContent(/[−-]5,496\.25百万円/);
  });

  it("楽天の調整後支払利息グラフに推計値と4期移動平均を表示する", async () => {
    const { container } = render(await CompanyPage({ params: Promise.resolve({ slug: "rakuten" }) }));

    const quarterlyTable = screen.getByRole("table", {
      name: /調整後支払利息（推計）の四半期別業績/,
    });
    expect(within(quarterlyTable).getByRole("row", { name: /2024年 Q1/ })).toHaveTextContent(/[−-]14,003百万円/);
    expect(within(quarterlyTable).getByRole("row", { name: /2026年 Q3/ })).toHaveTextContent(/[−-]18,860百万円/);
    expect(container).toHaveTextContent("推計");
    expect(container).toHaveTextContent("非金融事業の現金支払利息の実績ではありません。");

    const tabs = within(screen.getByRole("tablist", { name: "調整後支払利息（推計）の表示方法" }));
    fireEvent.click(tabs.getByRole("tab", { name: "4期MA" }));
    const movingAverageTable = screen.getByRole("table", {
      name: /調整後支払利息（推計）の4期移動平均/,
    });
    expect(within(movingAverageTable).getByRole("row", { name: /2024年 Q4/ })).toHaveTextContent(/[−-]18,274\.75百万円/);
    expect(within(movingAverageTable).getByRole("row", { name: /2025年 Q4/ })).toHaveTextContent(/[−-]18,608\.50百万円/);
  });

  it("楽天の投下資本グラフに金融事業を除く定義と出典を表示する", async () => {
    const { container } = render(
      await CompanyPage({ params: Promise.resolve({ slug: "rakuten" }) }),
    );
    const capitalSection = container.querySelector<HTMLElement>("#capital-quarterly-heading")?.parentElement?.parentElement;

    expect(capitalSection).toBeInTheDocument();
    expect(capitalSection).toHaveTextContent("2024年12月期Q1〜2026年12月期Q3の各四半期末残高");
    expect(capitalSection).toHaveTextContent("金融事業を除く");
    expect(capitalSection).toHaveTextContent("証券・カード・銀行事業の借入金、銀行預金、リース負債等を含まず");
    expect(capitalSection).toHaveTextContent("会社公表の非金融事業総有利子負債");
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
    expect(
      within(sourceDetails as HTMLElement).getByRole("link", {
        name: "楽天グループ 2026年12月期第3四半期 決算説明会資料（非金融事業の有利子負債の定義）",
      }),
    ).toHaveAttribute(
      "href",
      "https://corp.rakuten.co.jp/investors/assets/doc/documents/26Q3PPT_J.pdf#page=61",
    );
  });

  it("楽天の現金グラフに金融5社控除の参考値、注意書きと出典を表示する", async () => {
    const { container } = render(
      await CompanyPage({ params: Promise.resolve({ slug: "rakuten" }) }),
    );
    const cashSection = container.querySelector<HTMLElement>("#cash-quarterly-heading")?.parentElement?.parentElement;
    const cashTable = screen.getByRole("table", {
      name: /現金及び現金同等物（金融5社を除く）の四半期別業績/,
    });

    expect(cashSection).toBeInTheDocument();
    expect(cashTable).toHaveTextContent("175,255");
    expect(cashTable).toHaveTextContent("232,771");
    expect(cashSection).toHaveTextContent("連結現金から差し引いた参考値");
    expect(cashSection).toHaveTextContent("連結消去を反映していません");

    const sourceDetails = Array.from(container.querySelectorAll("details")).find(
      (details) => details.querySelector("summary")?.textContent === "出典",
    );
    expect(sourceDetails).toBeInTheDocument();
    fireEvent.click(sourceDetails?.querySelector("summary") as HTMLElement);
    const dataSource = within(sourceDetails as HTMLElement)
      .getAllByRole("link")
      .find((link) => link.getAttribute("href") === "https://corp.rakuten.co.jp/investors/assets/doc/documents/26Q3Datasheet.xlsx");
    expect(dataSource).toBeInTheDocument();
    expect(dataSource).toHaveTextContent("詳細データシート");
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
