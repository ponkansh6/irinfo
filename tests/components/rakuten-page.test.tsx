import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import CompanyPage, { generateStaticParams } from "@/app/companies/[slug]/page";
import Home from "@/app/page";
import { rakutenPresentation } from "@/lib/data/companies/rakuten";

describe("CompanyPage（楽天）", () => {
  it("静的パラメータに ntt と rakuten と kddi と softbank が含まれる", () => {
    expect(generateStaticParams()).toEqual([{ slug: "ntt" }, { slug: "rakuten" }, { slug: "kddi" }, { slug: "softbank" }, { slug: "hitachi" }, { slug: "nec" }, { slug: "fujitsu" }]);
  });

  it("楽天の決算概要と見解セクションを表示し、NTTの情報を含まない", async () => {
    const { container } = render(
      await CompanyPage({ params: Promise.resolve({ slug: "rakuten" }) }),
    );

    expect(screen.getByRole("heading", { level: 1 }).textContent).toContain("楽天グループ株式会社");
    expect(screen.getByRole("heading", { level: 1 }).textContent).toContain("2026年12月期 第3四半期");
    expect(container.textContent).toContain("証券コード: 4755");
    const snapshot = screen.getByRole("region", { name: "業績サマリー" });
    expect(snapshot).toHaveTextContent("↑ 885.8億円");
    expect(snapshot).toHaveTextContent("↑ 776.6億円");
    const navigation = screen.getByRole("navigation", { name: "ページ内目次" });
    expect(within(navigation).getByRole("link", { name: "投下資本" })).toHaveAttribute(
      "href",
      "#capital-quarterly-heading",
    );
    expect(within(navigation).queryByRole("link", { name: "現金等" })).not.toBeInTheDocument();
    const navigationLinks = within(navigation).getAllByRole("link");
    expect(navigationLinks.map((link) => link.textContent)).toEqual([
      "業績概要", "業績グラフ", "事業別利益", "構成比", "営業費用", "金融・税", "利益要因", "投下資本", "FCF", "年間指標", "見解",
    ]);
    const navigationTargetIds = navigationLinks.map((link) => link.getAttribute("href")?.slice(1));
    const targetsInDocumentOrder = [...navigationTargetIds].sort((first, second) => {
      const firstTarget = container.querySelector(`#${first}`);
      const secondTarget = container.querySelector(`#${second}`);
      return firstTarget!.compareDocumentPosition(secondTarget!) & Node.DOCUMENT_POSITION_FOLLOWING
        ? -1
        : 1;
    });
    expect(navigationTargetIds).toEqual(targetsInDocumentOrder);
    expect(
      screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent),
    ).toEqual(["業績サマリー", "業績グラフ", "年間指標", "当期の見解とトピック"]);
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

  it("楽天の金融事業支払利息と現金同等物グラフを表示しない", async () => {
    const { container } = render(await CompanyPage({ params: Promise.resolve({ slug: "rakuten" }) }));
    expect(container).not.toHaveTextContent("金融事業の支払利息");
    expect(container).not.toHaveTextContent("現金及び現金同等物");
    expect(container.querySelector("#cash-quarterly-heading")).toBeNull();
    expect(screen.getByRole("heading", { name: "営業費用", level: 3 })).toBeInTheDocument();
  });

  it("楽天の調整後支払利息グラフに推計値と4期移動平均を表示する", async () => {
    const { container } = render(await CompanyPage({ params: Promise.resolve({ slug: "rakuten" }) }));

    const quarterlyTable = screen.getByRole("table", {
      name: /調整後支払利息（推計）の四半期別業績/,
    });
    expect(within(quarterlyTable).getByRole("row", { name: /2024年 Q1/ })).toHaveTextContent(/14,003百万円/);
    expect(within(quarterlyTable).getByRole("row", { name: /2026年 Q3/ })).toHaveTextContent(/18,860百万円/);
    expect(container).toHaveTextContent("推計");
    expect(container).toHaveTextContent("非金融事業の現金支払利息の実績ではありません。");

    const tabs = within(screen.getByRole("tablist", { name: "調整後支払利息（推計）の表示方法" }));
    fireEvent.click(tabs.getByRole("tab", { name: "4期MA" }));
    const movingAverageTable = screen.getByRole("table", {
      name: /調整後支払利息（推計）の4期移動平均/,
    });
    expect(within(movingAverageTable).getByRole("row", { name: /2024年 Q4/ })).toHaveTextContent(/18,274\.75百万円/);
    expect(within(movingAverageTable).getByRole("row", { name: /2025年 Q4/ })).toHaveTextContent(/18,608\.50百万円/);
  });

  it("楽天の投下資本グラフに金融事業を除く定義と出典を表示する", async () => {
    const { container } = render(
      await CompanyPage({ params: Promise.resolve({ slug: "rakuten" }) }),
    );
    const capitalSection = container.querySelector<HTMLElement>("#capital-quarterly-heading")?.parentElement?.parentElement;

    expect(capitalSection).toBeInTheDocument();
    expect(capitalSection).toHaveTextContent("金融事業を除く参考値");
    expect(capitalSection).toHaveTextContent("四半期末残高");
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

it("shows attributable profit annual history with signed values and source, independently of the quarterly chart", async () => {
  const { container } = render(await CompanyPage({ params: Promise.resolve({ slug: "rakuten" }) }));
  const chart = container.querySelector("#netIncomeAttributableToOwners-chart") as HTMLElement;
  expect(chart).not.toBeNull();
  const annual = within(screen.getByRole("region", { name: "年間指標" }));
  fireEvent.change(annual.getByRole("combobox"), { target: { value: "netIncomeAttributableToOwners" } });
  expect(annual.getByRole("table", { name: /年間推移/ })).toHaveTextContent("2025年12月期-177,886百万円");
  fireEvent.click(annual.getByText("年次の値と出典"));
  expect(annual.getByText(/有価証券報告書/, { selector: "details p" })).toBeVisible();
  expect(within(chart).getByRole("table", { name: /四半期別業績/ })).toBeInTheDocument();
  fireEvent.click(within(chart).getByRole("tab", { name: "4期MA" }));
  expect(within(chart).getByRole("table", { name: /4期移動平均/ })).toBeInTheDocument();
});
