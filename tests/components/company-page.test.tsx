import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import CompanyPage from "@/app/companies/[slug]/page";
import { nttPresentation } from "@/lib/data/companies/ntt";

describe("CompanyPage", () => {
  it("keeps reference information closed until requested, then exposes the ticker and IR link", async () => {
    const { container } = render(
      await CompanyPage({ params: Promise.resolve({ slug: "ntt" }) }),
    );
    const referenceDetails = container.querySelector<HTMLDetailsElement>(
      "details.companyReference",
    );

    expect(referenceDetails).not.toBeNull();
    expect(referenceDetails?.open).toBe(false);

    const summary = within(referenceDetails as HTMLElement).getByText("参考情報");
    fireEvent.click(summary);

    expect(referenceDetails?.open).toBe(true);
    expect(referenceDetails).toHaveTextContent("証券コード: 9432");
    expect(
      within(referenceDetails as HTMLElement).getByRole("link", {
        name: "公式IRページ（新しいタブで開く）",
      }),
    ).toHaveAttribute("href", "https://group.ntt/jp/ir/");
  });

  it("shows the earnings summary and comparison sections, without presentation h2 section", async () => {
    const { container } = render(await CompanyPage({ params: Promise.resolve({ slug: "ntt" }) }));

    expect(
      screen
        .getAllByRole("heading", { level: 2 })
        .map((heading) => heading.textContent),
    ).toEqual([
      "業績グラフ",
      "当期の見解とトピック",
    ]);
    expect(screen.queryByRole("heading", { name: "決算プレゼンテーション", level: 2 })).toBeNull();
    expect(screen.queryByText("通期業績予想")).toBeNull();
    expect(screen.queryByText("配当")).toBeNull();
    expect(screen.getAllByRole("table")).toHaveLength(17);
    expect(screen.getByRole("heading", { name: "投下資本の内訳（ROIC用）", level: 3 })).toBeInTheDocument();
    expect(screen.getByRole("table", { name: /有利子負債の四半期別業績/ })).toHaveTextContent("10,577,025");
    expect(screen.getByRole("table", { name: /自己資本（ROIC用）の四半期別業績/ })).toHaveTextContent("9,968,123");

    for (const label of [
      "総合ICTセグメント 営業利益",
      "グローバル・ソリューションセグメント 営業利益",
      "地域通信セグメント 営業利益",
    ]) {
      const figure = screen.getByRole("heading", { name: label, level: 3 }).closest("figure");
      expect(figure).toBeInTheDocument();
      expect(within(figure as HTMLElement).getByRole("tab", { name: "四半期" })).toBeInTheDocument();
      expect(within(figure as HTMLElement).getByRole("tab", { name: "4期MA" })).toBeInTheDocument();
    }

    // 決算概要の出典が details アコーディオン内にある
    const earningsSummarySection = container.querySelector("section:has(#earnings-summary-heading)");
    const sourceDetails = Array.from(
      earningsSummarySection?.querySelectorAll("details") ?? [],
    ).find((d) => d.querySelector("summary")?.textContent === "出典");
    expect(sourceDetails).toBeInTheDocument();
    expect(sourceDetails?.tagName).toBe("DETAILS");
    expect(sourceDetails?.querySelector("summary")?.textContent).toBe("出典");

    // 参考資料アコーディオン（比較セクション末尾）にプレゼン情報が含まれる
    expect(screen.getByText(nttPresentation.title)).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "公式資料を開く（PDF）" }),
    ).toHaveAttribute("href", nttPresentation.documentUrl);
  });

  it("NTTの主要3セグメント営業利益グラフを四半期別と4期MAで切り替える", async () => {
    render(await CompanyPage({ params: Promise.resolve({ slug: "ntt" }) }));

    const ictFigure = screen.getByRole("heading", {
      name: "総合ICTセグメント 営業利益",
      level: 3,
    }).closest("figure")!;
    expect(within(ictFigure).getByRole("table", {
      name: /総合ICTセグメント 営業利益の四半期別業績/,
    })).toHaveTextContent("277,959");

    fireEvent.click(within(ictFigure).getByRole("tab", { name: "4期MA" }));
    expect(within(ictFigure).getByRole("tab", { name: "4期MA" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(within(ictFigure).getByRole("table", {
      name: /総合ICTセグメント 営業利益の4期移動平均/,
    })).toHaveTextContent("281,768.25");
  });

  it("NTTの営業費用3科目を四半期別と4期MAで表示する", async () => {
    render(await CompanyPage({ params: Promise.resolve({ slug: "ntt" }) }));

    const expectedFigures = [
      {
        label: "人件費",
        quarterlyValue: "-779,863",
        movingAverageValue: "-752,553.5",
      },
      {
        label: "減価償却費・除却費",
        quarterlyValue: "-442,442",
        movingAverageValue: "-437,493.75",
      },
      {
        label: "経費",
        quarterlyValue: "-1,543,070",
        movingAverageValue: "-1,639,721",
      },
    ];

    for (const { label, quarterlyValue, movingAverageValue } of expectedFigures) {
      const figure = screen.getByRole("heading", { name: label, level: 3 }).closest("figure")!;
      const quarterlyTable = within(figure).getByRole("table", {
        name: new RegExp(`${label}の四半期別業績`),
      });
      expect(quarterlyTable).toHaveTextContent(quarterlyValue);
      expect(quarterlyTable).toHaveTextContent("2024年度 Q1");
      expect(within(figure).getByRole("tab", { name: "四半期" })).toBeInTheDocument();

      fireEvent.click(within(figure).getByRole("tab", { name: "4期MA" }));
      expect(within(figure).getByRole("tab", { name: "4期MA" })).toHaveAttribute(
        "aria-selected",
        "true",
      );
      expect(
        within(figure).getByRole("table", {
          name: new RegExp(`${label}の4期移動平均`),
        }),
      ).toHaveTextContent(movingAverageValue);
    }
  });

  it("楽天の3セグメントNon-GAAP営業利益を四半期別と4期MAで切り替える", async () => {
    render(await CompanyPage({ params: Promise.resolve({ slug: "rakuten" }) }));

    const internetFigure = screen.getByRole("heading", {
      name: "インターネットサービス Non-GAAP営業利益",
      level: 3,
    }).closest("figure")!;
    expect(within(internetFigure).getByRole("table", {
      name: /インターネットサービス Non-GAAP営業利益の四半期別業績/,
    })).toHaveTextContent("10,478");

    fireEvent.click(within(internetFigure).getByRole("tab", { name: "4期MA" }));
    expect(within(internetFigure).getByRole("tab", { name: "4期MA" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(within(internetFigure).getByRole("table", {
      name: /インターネットサービス Non-GAAP営業利益の4期移動平均/,
    })).toHaveTextContent("16,456.75");

    const mobileFigure = screen.getByRole("heading", {
      name: "モバイル Non-GAAP営業利益",
      level: 3,
    }).closest("figure")!;
    expect(within(mobileFigure).getByRole("table", {
      name: /モバイル Non-GAAP営業利益の四半期別業績/,
    })).toHaveTextContent("-28,658");
  });

  it("provides in-page links to each existing section heading", async () => {
    const { container } = render(
      await CompanyPage({ params: Promise.resolve({ slug: "ntt" }) }),
    );
    const navigation = screen.getByRole("navigation", { name: "ページ内目次" });
    const expectedIds = [
      "earnings-summary-heading",
      "capital-quarterly-heading",
      "segment-quarterly-heading",
      "expense-quarterly-heading",
      "free-cash-flow-chart",
      "segment-composition-heading",
      "earnings-adjustment-quarterly-heading",
      "profit-waterfall-operating-chart",
      "presentation-comparison-heading",
    ];
    const expectedLabels = [
      "業績",
      "投下資本",
      "事業別利益",
      "営業費用",
      "FCF",
      "構成比",
      "金融・税",
      "利益要因",
      "見解",
    ];
    const links = Array.from(navigation.querySelectorAll<HTMLAnchorElement>("a"));

    expect(links.map((link) => link.hash.slice(1))).toEqual(expectedIds);
    expect(links.map((link) => link.textContent?.trim())).toEqual(expectedLabels);
    for (const headingId of expectedIds) {
      expect(container.querySelectorAll(`#${headingId}`)).toHaveLength(1);
    }
  });

  it("楽天の営業費用リンクと4系列の四半期値・4期MAを表示する", async () => {
    const { container } = render(
      await CompanyPage({ params: Promise.resolve({ slug: "rakuten" }) }),
    );
    const navigation = screen.getByRole("navigation", { name: "ページ内目次" });

    expect(within(navigation).getByRole("link", { name: "営業費用" })).toHaveAttribute(
      "href",
      "#expense-quarterly-heading",
    );
    expect(container.querySelectorAll("#expense-quarterly-heading")).toHaveLength(1);

    const expectedFigures = [
      { label: "原価", quarterlyValue: "-160,685", movingAverageValue: "-166,267.75" },
      { label: "人件費", quarterlyValue: "-89,283", movingAverageValue: "-89,417.5" },
      { label: "減価償却費", quarterlyValue: "-81,673", movingAverageValue: "-80,028" },
      { label: "広告など販促", quarterlyValue: "-77,844", movingAverageValue: "-88,793.25" },
    ];

    for (const { label, quarterlyValue, movingAverageValue } of expectedFigures) {
      const figure = screen.getByRole("heading", { name: label, level: 3 }).closest("figure")!;
      expect(within(figure).getByRole("table", {
        name: new RegExp(`${label}の四半期別業績`),
      })).toHaveTextContent(quarterlyValue);
      expect(within(figure).getByRole("table", {
        name: new RegExp(`${label}の四半期別業績`),
      })).toHaveTextContent("2024年 Q1");

      fireEvent.click(within(figure).getByRole("tab", { name: "4期MA" }));
      expect(within(figure).getByRole("table", {
        name: new RegExp(`${label}の4期移動平均`),
      })).toHaveTextContent(movingAverageValue);
    }

    for (const link of navigation.querySelectorAll<HTMLAnchorElement>("a")) {
      expect(container.querySelector(link.hash)).not.toBeNull();
    }
  });

  it("NTTの投下資本グラフに期間、残高、算出方法と出典を表示する", async () => {
    const { container } = render(
      await CompanyPage({ params: Promise.resolve({ slug: "ntt" }) }),
    );
    const capitalSection = container.querySelector<HTMLElement>("#capital-quarterly-heading")?.parentElement?.parentElement;

    expect(capitalSection).toBeInTheDocument();
    expect(capitalSection).toHaveTextContent("2024年度Q1〜2026年度Q2の各四半期末残高");
    expect(capitalSection).toHaveTextContent("リース負債とその他の金融負債を含みません");
    const sourceDetails = Array.from(container.querySelectorAll("details")).find(
      (details) => details.querySelector("summary")?.textContent === "出典",
    );
    expect(sourceDetails).toBeInTheDocument();
    fireEvent.click(sourceDetails?.querySelector("summary") as HTMLElement);
    const firstCapitalSource = within(sourceDetails as HTMLElement)
      .getAllByRole("link")
      .find((link) => link.getAttribute("href") === "https://group.ntt/jp/ir/library/results/2024/pdf/fy2024q1kessan0807.pdf");
    expect(firstCapitalSource).toBeInTheDocument();
    expect(firstCapitalSource).toHaveTextContent("2024年度 第1四半期決算短信");
    expect(
      within(sourceDetails as HTMLElement).getAllByRole("link").filter(
        (link) => link.getAttribute("href") === "https://group.ntt/jp/ir/library/results/2024/pdf/fy2024q1kessan0807.pdf",
      ),
    ).toHaveLength(1);
  });
});
