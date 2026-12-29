import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import CompanyPage from "@/app/companies/[slug]/page";
import Home from "@/app/page";
import { kddiPresentation } from "@/lib/data/companies/kddi";

describe("CompanyPage（KDDI）", () => {
  it("registryから解決され、年度ラベル・単位・出典を表示する", async () => {
    const { container } = render(
      await CompanyPage({ params: Promise.resolve({ slug: "kddi" }) }),
    );

    expect(screen.getByRole("heading", { level: 1 }).textContent).toContain("KDDI株式会社");
    expect(screen.getByRole("heading", { level: 1 }).textContent).toContain(
      "2026年度 第2四半期（中間期）",
    );
    expect(container.textContent).toContain("証券コード: 9433");

    const fcf = container.querySelector("#free-cash-flow-chart")!;
    expect(fcf.querySelector("svg title")).toHaveTextContent("2024年度Q1〜2026年度Q2");
    expect(fcf.querySelector("table")).toHaveTextContent("2025年度Q4");
    expect(fcf.querySelector("svg")).not.toHaveTextContent("年3月期");
    expect(container.querySelector("#segment-composition-heading")?.parentElement).toHaveTextContent("2025年度 第2四半期");
    expect(container.querySelector("#profit-waterfall-operating-chart")).toHaveTextContent("2026年度");
    expect(container.querySelector(".sourceList")).toHaveTextContent("2027年3月期");

    const navigation = screen.getByRole("navigation", { name: "ページ内目次" });
    expect(
      within(navigation).getAllByRole("link").map((link) => link.textContent),
    ).toEqual(["業績概要", "業績グラフ", "事業別利益", "構成比", "営業費用", "金融・税", "利益要因", "投下資本", "FCF", "年間指標", "見解"]);

    expect(
      screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent),
    ).toEqual(["業績サマリー", "業績グラフ", "年間指標", "当期の見解とトピック"]);
    expect(
      screen.getByRole("heading", { name: "セグメント構成前年同期比比較", level: 3 }),
    ).toBeInTheDocument();

    expect(
      screen.getByRole("heading", { name: /セグメント別調整後営業利益/, level: 3 }),
    ).toBeInTheDocument();
    expect(container.textContent).toContain("テレコムコア 調整後営業利益");
    expect(container.textContent).toContain("パーソナルグロース 調整後営業利益");
    expect(container.textContent).not.toContain("ビジネスグロース 調整後営業利益");

    // Q2単独値（中間累計3,052,811 - Q1累計1,487,316）が値表に出る
    expect(container.textContent).toContain("1,565,495");
    expect(container.textContent).toContain("百万円");
    // セグメント利益から調整後営業利益への照合
    expect(container.textContent).toContain("633,954");
    expect(container.textContent).toContain("633,082");

    expect(screen.getAllByText(kddiPresentation.title).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByRole("link", { name: "公式資料を開く（PDF）" })).toHaveAttribute(
      "href",
      kddiPresentation.documentUrl,
    );
    const sourceLinks = [...container.querySelectorAll("a")].filter((link) =>
      (link.getAttribute("href") ?? "").includes("kddi_2027_2qc"),
    );
    expect(sourceLinks.length).toBeGreaterThanOrEqual(1);

    expect(container.textContent).not.toContain("NTT株式会社");
    expect(container.textContent).not.toContain("楽天グループ株式会社");
    for (const link of container.querySelectorAll("a")) {
      expect(link.getAttribute("href") ?? "").not.toContain("group.ntt");
      expect(link.getAttribute("href") ?? "").not.toContain("corp.rakuten.co.jp");
    }
  });

  it("四半期バーの色は相対順（最古=barOldest、中間=barMiddle、最新=barLatest）", async () => {
    const { container } = render(
      await CompanyPage({ params: Promise.resolve({ slug: "kddi" }) }),
    );
    const firstChart = container.querySelector("#operatingRevenue-chart svg");
    const classes = Array.from(firstChart!.querySelectorAll("rect"))
      .map((rect) => rect.getAttribute("class") ?? "")
      .filter((className) => className.includes("bar"));
    expect(classes).toHaveLength(10);
    expect(classes.slice(0, 4).every((c) => c.includes("barOldest"))).toBe(true);
    expect(classes.slice(4, 8).every((c) => c.includes("barMiddle"))).toBe(true);
    expect(classes.slice(8).every((c) => c.includes("barLatest"))).toBe(true);
  });
});

describe("Home（企業一覧）", () => {
  it("KDDIを1項目掲載し、個別ページへリンクする", () => {
    render(<Home />);
    expect(screen.getByText("KDDI株式会社")).toBeInTheDocument();
    expect(
      screen.getByRole("link", {
        name: "KDDI株式会社 2026年度 第2四半期（中間期）の決算概要を見る",
      }),
    ).toHaveAttribute("href", "/companies/kddi");
  });
});
