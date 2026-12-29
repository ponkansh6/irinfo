import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import CompanyPage from "@/app/companies/[slug]/page";
import Home from "@/app/page";
import { softbankPresentation } from "@/lib/data/companies/softbank";

describe("CompanyPage（ソフトバンク）", () => {
  it("registryから解決され、年度ラベル・単位・出典を表示する", async () => {
    const { container } = render(
      await CompanyPage({ params: Promise.resolve({ slug: "softbank" }) }),
    );

    expect(screen.getByRole("heading", { level: 1 }).textContent).toContain(
      "ソフトバンク株式会社",
    );
    expect(screen.getByRole("heading", { level: 1 }).textContent).toContain(
      "2026年度 第2四半期（中間期）",
    );
    expect(container.textContent).toContain("証券コード: 9434");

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
      screen.getByRole("heading", { name: "セグメント構成前年同期比比較", level: 3 }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /セグメント別営業利益/, level: 3 }),
    ).toBeInTheDocument();
    expect(container.textContent).toContain("コンシューマ 営業利益");
    expect(container.textContent).toContain("メディア・EC 営業利益");
    expect(container.textContent).not.toContain("ファイナンス 営業利益");
    expect(container.textContent).toContain("コンシューマ");
    expect(container.textContent).toContain("メディア・EC");

    // Q2単独値（中間累計3,798,747 - Q1累計1,814,722）が値表に出る
    expect(container.textContent).toContain("1,984,025");
    expect(container.textContent).toContain("百万円");
    // セグメント利益から連結営業利益への照合
    expect(container.textContent).toContain("640,227");
    expect(container.textContent).toContain("642,134");

    expect(screen.getAllByText(softbankPresentation.title).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByRole("link", { name: "公式資料を開く（PDF）" })).toHaveAttribute(
      "href",
      softbankPresentation.documentUrl,
    );
    const sourceLinks = [...container.querySelectorAll("a")].filter((link) =>
      (link.getAttribute("href") ?? "").includes("sbkk_financial_report_20261109"),
    );
    expect(sourceLinks.length).toBeGreaterThanOrEqual(1);

    expect(container.textContent).not.toContain("NTT株式会社");
    expect(container.textContent).not.toContain("KDDI株式会社");
    for (const link of container.querySelectorAll("a")) {
      expect(link.getAttribute("href") ?? "").not.toContain("group.ntt");
      expect(link.getAttribute("href") ?? "").not.toContain("kddi.com");
      expect(link.getAttribute("href") ?? "").not.toContain("group.softbank");
    }
  });
});

describe("Home（企業一覧）", () => {
  it("ソフトバンクを1項目掲載し、個別ページへリンクする", () => {
    render(<Home />);
    expect(screen.getByText("ソフトバンク株式会社")).toBeInTheDocument();
    expect(
      screen.getByRole("link", {
        name: "ソフトバンク株式会社 2026年度 第2四半期（中間期）の決算概要を見る",
      }),
    ).toHaveAttribute("href", "/companies/softbank");
  });
});
