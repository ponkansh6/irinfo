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
      "業績サマリー",
      "業績グラフ",
      "年間指標",
      "当期の見解とトピック",
    ]);
    expect(screen.queryByRole("heading", { name: "決算プレゼンテーション", level: 2 })).toBeNull();
    expect(screen.queryByText("通期業績予想")).toBeNull();
    expect(screen.queryByText("配当")).toBeNull();
    expect(screen.getAllByRole("table")).toHaveLength(20);
    expect(screen.getByRole("heading", { name: "投下資本の内訳", level: 3 })).toBeInTheDocument();
    const debtTable = screen.getByRole("table", {
      name: /有利子負債（金融事業を除く）の四半期別業績/,
    });
    expect(debtTable).toHaveTextContent("14,931,200");
    expect(debtTable).toHaveTextContent("10,577,025");
    expect(within(debtTable).queryAllByText("—")).toHaveLength(0);
    expect(screen.getByRole("table", { name: /自己資本の四半期別業績/ })).toHaveTextContent("9,968,123");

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
        quarterlyValue: "779,863",
        movingAverageValue: "752,553.5",
      },
      {
        label: "減価償却費・除却費",
        quarterlyValue: "442,442",
        movingAverageValue: "437,493.75",
      },
      {
        label: "経費",
        quarterlyValue: "1,543,070",
        movingAverageValue: "1,639,721",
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

  it("NTTの調整後支払利息の推計値を四半期別と4期MAで表示する", async () => {
    const { container } = render(await CompanyPage({ params: Promise.resolve({ slug: "ntt" }) }));

    const quarterlyTable = screen.getByRole("table", {
      name: /調整後支払利息（推計）の四半期別業績/,
    });
    expect(within(quarterlyTable).getByRole("row", { name: /2024年度 Q1/ })).toHaveTextContent("30,216");
    expect(within(quarterlyTable).getByRole("row", { name: /2026年度 Q2/ })).toHaveTextContent("69,622");
    expect(container).toHaveTextContent("非金融事業の現金支払利息の実績ではありません。");

    const tabs = within(screen.getByRole("tablist", { name: "調整後支払利息（推計）の表示方法" }));
    fireEvent.click(tabs.getByRole("tab", { name: "4期MA" }));
    const movingAverageTable = screen.getByRole("table", {
      name: /調整後支払利息（推計）の4期移動平均/,
    });
    expect(within(movingAverageTable).getByRole("row", { name: /2024年度 Q4/ })).toHaveTextContent("32,206.25");
    expect(within(movingAverageTable).getByRole("row", { name: /2025年度 Q4/ })).toHaveTextContent("51,373.25");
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
      "earnings-snapshot-heading",
      "earnings-summary-heading",
      "segment-quarterly-heading",
      "segment-composition-heading",
      "expense-quarterly-heading",
      "earnings-adjustment-quarterly-heading",
      "profit-waterfall-operating-chart",
      "capital-quarterly-heading",
      "free-cash-flow-chart",
      "annual-metrics-heading",
      "presentation-comparison-heading",
    ];
    const expectedLabels = [
      "業績概要",
      "業績グラフ",
      "事業別利益",
      "構成比",
      "営業費用",
      "金融・税",
      "利益要因",
      "投下資本",
      "FCF",
      "年間指標",
      "見解",
    ];
    const links = Array.from(navigation.querySelectorAll<HTMLAnchorElement>("a"));

    expect(links.map((link) => link.hash.slice(1))).toEqual(expectedIds);
    expect(links.map((link) => link.textContent?.trim())).toEqual(expectedLabels);
    for (const headingId of expectedIds) {
      expect(container.querySelectorAll(`#${headingId}`)).toHaveLength(1);
    }
    const targetsInDocumentOrder = [...expectedIds].sort((first, second) => {
      const firstTarget = container.querySelector(`#${first}`)!;
      const secondTarget = container.querySelector(`#${second}`)!;
      return firstTarget.compareDocumentPosition(secondTarget) & Node.DOCUMENT_POSITION_FOLLOWING
        ? -1
        : 1;
    });
    expect(expectedIds).toEqual(targetsInDocumentOrder);
    const snapshot = screen.getByRole("region", { name: "業績サマリー" });
    expect(within(snapshot).getByText("前年同期比")).toBeInTheDocument();
    expect(within(snapshot).getByText(/2026年度 第2四半期/)).toBeInTheDocument();
    expect(within(snapshot).getByText("営業収益")).toBeInTheDocument();
    expect(within(snapshot).getByText("営業利益")).toBeInTheDocument();
    expect(within(snapshot).getByText("当社に帰属する中間利益")).toBeInTheDocument();
    expect(within(snapshot).getByText("↑ 8.7%")).toBeInTheDocument();
    const snapshotLinks = within(snapshot).getAllByRole("link");
    expect(snapshotLinks).toHaveLength(3);
    for (const link of snapshotLinks) {
      expect(container.querySelector(link.getAttribute("href")!)?.tagName).toBe("FIGURE");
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
      { label: "原価", quarterlyValue: "160,685", movingAverageValue: "166,267.75" },
      { label: "人件費", quarterlyValue: "89,283", movingAverageValue: "89,417.5" },
      { label: "減価償却費", quarterlyValue: "81,673", movingAverageValue: "80,028" },
      { label: "広告など販促", quarterlyValue: "77,844", movingAverageValue: "88,793.25" },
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

  it("NTTの有利子負債グラフに銀行連結前後の定義、値と出典を表示する", async () => {
    const { container } = render(
      await CompanyPage({ params: Promise.resolve({ slug: "ntt" }) }),
    );
    const capitalSection = container.querySelector<HTMLElement>("#capital-quarterly-heading")?.parentElement?.parentElement;

    expect(capitalSection).toBeInTheDocument();
    expect(capitalSection).toHaveTextContent("2025年度Q2まで銀行連結前");
    expect(capitalSection).toHaveTextContent("2025年度Q3以降は金融事業を除く");
    expect(capitalSection).toHaveTextContent("カード事業などを含む");
    expect(capitalSection).toHaveTextContent("参考値");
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
    expect(
      within(sourceDetails as HTMLElement).getByRole("link", {
        name: "NTT 2026年度第2四半期 連結サマリー",
      }),
    ).toHaveAttribute(
      "href",
      "https://group.ntt/jp/ir/library/timely_disclosure/2026/pdf/016.pdf#page=5",
    );
  });

  it("NTTの現金グラフを表示しない", async () => {
    const { container } = render(
      await CompanyPage({ params: Promise.resolve({ slug: "ntt" }) }),
    );
    expect(container.querySelector("#cash-quarterly-heading")).toBeNull();
    expect(screen.queryByRole("link", { name: "現金等" })).not.toBeInTheDocument();
  });
});

it.each([
  ["kddi", "586,981"], ["softbank", "581,904"],
  ["ntt", "3,214,887"], ["rakuten", "380,873"],
])("shows twelve annual personnel periods for %s", async (slug, latest) => {
  render(await CompanyPage({ params: Promise.resolve({ slug }) }));
  const quarterly = screen.queryByRole("heading", { name: "人件費" })?.closest("figure");
  if (slug === "kddi") {
    expect(quarterly).toBeUndefined();
  } else {
    const chart = within(quarterly!);
    expect(chart.getAllByRole("tab")).toHaveLength(2);
    if (slug === "softbank") {
      expect(chart.getByRole("table")).toHaveTextContent("73,500");
      expect(chart.getByText(/メディア・EC事業とファイナンス事業を除く/, { selector: "details p" })).not.toBeVisible();
      fireEvent.click(chart.getByRole("tab", { name: "4期MA" }));
      expect(chart.getByRole("table")).toHaveTextContent("73,950");
    }
  }

  const annual = within(screen.getByRole("region", { name: "年間指標" }));
  const select = annual.getByRole("combobox", { name: "指標" });
  expect(select).toHaveValue("operatingRevenue");
  expect(annual.getAllByRole("option").map((item) => item.textContent)).toEqual([
    "売上高・営業収益", "営業利益", "親会社帰属利益", "営業費用", "設備投資額", "人件費",
  ]);
  expect(screen.queryByRole("tab", { name: "長期" })).toBeNull();
  fireEvent.change(select, { target: { value: "personnel" } });
  expect(annual.getByRole("table", { name: /人件費の年間推移/ }).querySelectorAll("tbody tr")).toHaveLength(12);
  expect(annual.getByRole("table")).toHaveTextContent(latest);
  const image = annual.getByRole("img");
  expect(image.querySelectorAll("rect > title")).toHaveLength(slug === "softbank" ? 11 : 12);
  expect(image.querySelector("title")).toHaveTextContent(slug === "rakuten" ? "2014年12月期〜2025年12月期" : "2014年度〜2025年度");
  expect(within(image).getByText("2025")).toBeInTheDocument();
  expect(within(image).getByText("25")).toBeInTheDocument();
  expect(within(image).queryByText("2026")).toBeNull();
  if (slug === "softbank") {
    expect(annual.getByRole("table")).toHaveTextContent("2014年度—");
    expect(annual.getByRole("table")).toHaveTextContent("2015年度175,735百万円");
    expect(annual.getByRole("table")).toHaveTextContent("2016年度182,711百万円");
    fireEvent.click(annual.getByText("年次の値と出典"));
    expect(annual.getByRole("link", { name: /上場時有価証券届出書/ })).toHaveAttribute(
      "href", "https://f.irbank.net/pdf/E04426/etc/S100EJ15.pdf",
    );
    expect(within(quarterly!).getByRole("tab", { name: "4期MA" })).toHaveAttribute("aria-selected", "true");
  }
});

it("年間指標だけを切り替え、対応する定義・出典・グラフを一つ表示する", async () => {
  render(await CompanyPage({ params: Promise.resolve({ slug: "ntt" }) }));
  const annual = within(screen.getByRole("region", { name: "年間指標" }));
  const select = annual.getByRole("combobox");
  select.focus();
  const checks = [
    ["operatingRevenue", "営業収益", "14,409,121"],
    ["operatingIncome", "営業利益", "1,706,221"],
    ["operatingExpenses", "営業費用", "12,702,900"],
    ["personnel", "人件費", "3,214,887"],
    ["capitalExpenditures", "設備投資額", "2,255,732"],
    ["operatingRevenue", "営業収益", "14,409,121"],
  ];
  for (const [key, name, amount] of checks) {
    fireEvent.change(select, { target: { value: key } });
    expect(select).toHaveFocus();
    expect(annual.getByRole("img").querySelector("title")).toHaveTextContent(name);
    expect(annual.getByRole("table")).toHaveTextContent("2025年度" + amount + "百万円");
    expect(annual.queryByRole("tab")).toBeNull();
    const summary = annual.getByText("年次の値と出典");
    const details = summary.closest("details")!;
    expect(details.open).toBe(false);
    fireEvent.click(summary);
    expect(details.open).toBe(true);
    expect(details).toHaveTextContent(amount);
    expect(within(details).getByRole("link", { name: /2026年3月期/ })).toHaveAttribute("href", expect.stringContaining("41yuho.pdf"));
    if (key === "operatingExpenses") expect(details).toHaveTextContent(/営業利益を引いた差額/);
  }
});

it("金融・税と投下資本の補足は個別に開閉でき、図と選択は維持される", async () => {
  render(await CompanyPage({ params: Promise.resolve({ slug: "ntt" }) }));
  const finance = within(screen.getByRole("region", { name: "純金融費用・法人税等の四半期推移" }));
  const capital = within(screen.getByRole("region", { name: "投下資本の内訳" }));
  const warning = finance.getByText(/^調整後支払利息は営業CF調整/, { selector: "p" });
  const scope = capital.getByText(/^有利子負債は2025年度Q2まで銀行連結前/, { selector: "p" });
  const toggle = finance.getByText("算出方法と補足");
  const ma = finance.getAllByRole("tab", { name: "4期MA" })[0];
  fireEvent.click(ma);
  expect(warning).not.toBeVisible();
  expect(scope).not.toBeVisible();
  fireEvent.click(toggle);
  expect(warning).toBeVisible();
  expect(scope).not.toBeVisible();
  fireEvent.click(toggle);
  expect(warning).not.toBeVisible();
  expect(ma).toHaveAttribute("aria-selected", "true");
  expect(finance.getAllByRole("img")[0]).toBeVisible();
});
