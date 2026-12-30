import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { EarningsSummaryView } from "@/components/earnings-summary/earnings-summary";
import { companyPageEntries } from "@/lib/data/companies/company-registry";

const rakuten = companyPageEntries.find((entry) => entry.slug === "rakuten")!;

function renderCompany(entry = rakuten) {
  return render(
    <EarningsSummaryView
      summary={entry.summary}
      quarterlySeries={entry.earnings.quarterlySeries}
      fcfSeries={entry.earnings.fcfSeries}
      segmentQuarterlySeries={entry.earnings.segmentQuarterlySeries}
      segmentQuarterlyMovingAverageSeries={entry.earnings.segmentQuarterlyMovingAverageSeries}
      segmentQuarterlyContext={entry.earnings.segmentQuarterlyContext}
      segmentComposition={entry.earnings.segmentComposition}
      description={entry.earnings.description}
    />,
  );
}

function renderRakuten() {
  return renderCompany(rakuten);
}

describe("EarningsSummaryView（楽天）", () => {
  it("3指標×11四半期のグラフとセグメント比較を表示する", () => {
    const { container } = renderRakuten();

    expect(
      screen.getAllByRole("heading", { level: 3 }).map((h) => h.textContent),
    ).toEqual([
      "売上収益",
      "営業利益",
      "親会社の所有者に帰属する四半期利益",
      "セグメント別Non-GAAP営業利益（セグメント売上収益合計の10%以上）",
      "インターネットサービス Non-GAAP営業利益",
      "フィンテック Non-GAAP営業利益",
      "モバイル Non-GAAP営業利益",
      "セグメント構成前年同期比比較",
      "当期の収益から営業利益まで",
      "当期の営業利益から帰属利益まで",
      "フリーキャッシュフロー",
    ]);
    expect(screen.getAllByRole("table")).toHaveLength(10);
    const figures = Array.from(container.querySelectorAll("figure"));
    const operatingTable = within(figures[7]!).getByRole("table");
    const attributableTable = within(figures[8]!).getByRole("table");
    const operatingRows = Array.from(operatingTable.querySelectorAll<HTMLTableRowElement>("tbody tr"));
    const attributableRows = Array.from(attributableTable.querySelectorAll<HTMLTableRowElement>("tbody tr"));
    expect(operatingRows.map((row) => row.cells[1]?.textContent)).toEqual([
      "売上収益",
      "原価",
      "人件費",
      "減価償却",
      "広告など販促",
      "その他",
      "営業利益",
    ]);
    expect(attributableRows.map((row) => row.cells[1]?.textContent)).toEqual([
      "営業利益",
      "金融収益・費用",
      "法人税等",
      "持分関連",
      "親会社の所有者に帰属する四半期利益",
    ]);
    expect(operatingRows.map((row) => row.cells[0]?.textContent)).toEqual([
      "合計",
      ...Array(5).fill("収益→営業利益"),
      "合計",
    ]);
    expect(attributableRows.map((row) => row.cells[0]?.textContent)).toEqual([
      "合計",
      ...Array(3).fill("営業利益→帰属利益"),
      "合計",
    ]);
    expect(operatingRows.slice(1, 6).map((row) => row.cells[2]?.textContent)).toEqual([
      "-516,163百万円",
      "-299,602百万円",
      "-224,778百万円",
      "-273,444百万円",
      "-602,207百万円",
    ]);
    expect(attributableRows.slice(1, 4).map((row) => row.cells[2]?.textContent)).toEqual([
      "-69,099百万円",
      "-41,301百万円",
      "-53,162百万円",
    ]);
    expect(attributableRows[4]?.cells[2]?.textContent).toBe("-73,638百万円");
    expect(screen.getAllByText("2026年12月期 第3四半期（累計）").length).toBeGreaterThanOrEqual(1);

    const revenueTable = screen.getByRole("table", { name: /売上収益/ });
    expect(within(revenueTable).getAllByRole("row")).toHaveLength(13);
    expect(
      within(revenueTable).getByRole("rowheader", { name: "2026年12月期Q3" }),
    ).toBeInTheDocument();
    expect(within(revenueTable).getByText("697,066百万円")).toBeInTheDocument();
  });

  it("楽天のセグメント共通の注意と算出方法を一度だけ示す", () => {
    const { container } = renderRakuten();
    const segmentHeading = screen.getByRole("heading", {
      level: 3,
      name: "セグメント別Non-GAAP営業利益（セグメント売上収益合計の10%以上）",
    });
    const segmentSection = segmentHeading.closest("section");
    expect(segmentSection).not.toBeNull();

    const comparisonNote =
      "FY25はAI費用配賦を遡及修正しています。FY26のポイント事業の一部移管はFY25に反映されていないため、年度をまたぐ比較に注意してください。";
    expect(within(segmentSection as HTMLElement).getAllByText(comparisonNote, { exact: true })).toHaveLength(1);

    const calculationDetails = within(segmentSection as HTMLElement).getByText("算出方法と補足").closest("details");
    const note = within(segmentSection!).getByText(comparisonNote);
    expect(note).not.toBeVisible();
    const toggle = calculationDetails!.querySelector("summary")!;
    fireEvent.click(toggle);
    expect(note).toBeVisible();
    expect(container.querySelector("details")).not.toHaveAttribute("open");
    fireEvent.click(toggle);
    expect(note).not.toBeVisible();
    expect(calculationDetails).not.toHaveAttribute("open");
    expect(within(calculationDetails as HTMLElement).getByText(/公式データシートに記載された四半期単独値/)).toBeInTheDocument();
    expect(within(calculationDetails as HTMLElement).getByText(/丸めにより決算短信と1百万円差/)).toBeInTheDocument();

    const segmentFigures = Array.from(segmentSection!.querySelectorAll("figure"));
    expect(segmentFigures).toHaveLength(3);
    for (const figure of segmentFigures) {
      const description = figure.querySelector("svg desc")?.textContent ?? "";
      const caption = figure.querySelector("figcaption")?.textContent ?? "";
      expect(description).not.toContain("公式データシートに記載された四半期単独値");
      expect(description).not.toContain("FY25はAI費用配賦を遡及修正しています");
      expect(caption).not.toContain("公式データシートの四半期単独Non-GAAP営業利益");
    }
    expect(container.textContent?.match(/公式データシートに記載された四半期単独値/g)).toHaveLength(1);
  });

  it("NTTの開示範囲と算出方法をセグメント共通の注記に集約する", () => {
    const ntt = companyPageEntries.find((entry) => entry.slug === "ntt")!;
    const { container } = renderCompany(ntt);
    const segmentHeading = screen.getByRole("heading", {
      level: 3,
      name: "セグメント別営業利益（売上高10%以上）",
    });
    const segmentSection = segmentHeading.closest("section");
    expect(segmentSection).not.toBeNull();

    expect(within(segmentSection as HTMLElement).getByText("算出方法と補足")).toBeInTheDocument();
    expect(segmentSection?.textContent).toContain("2026年度第2四半期累計");
    expect(segmentSection?.textContent).toContain("連結営業収益の10%以上");
    const globalDetails = container.querySelector("details");
    expect(globalDetails?.querySelector("summary")).toHaveTextContent("対象期間と算出方法");
    expect(globalDetails).toHaveTextContent("Q1が累計値");
    expect(globalDetails).toHaveTextContent("4期MA");

    const segmentFigures = Array.from(segmentSection!.querySelectorAll("figure"));
    expect(segmentFigures).toHaveLength(3);
    for (const figure of segmentFigures) {
      expect(figure.querySelector("figcaption")).toBeNull();
    }
    expect(container.textContent?.match(/Q1が累計値/g)).toHaveLength(1);
    expect(container.textContent).not.toContain("FY25はAI費用配賦");
    expect(container.textContent).not.toContain("ポイント事業の一部移管");
  });

  it("説明文と図表注記が12月期・Q3までの楽天表記になる", () => {
    const { container } = renderRakuten();
    const globalDetails = container.querySelector("details");
    expect(globalDetails).toHaveTextContent("2024年12月期Q1〜2026年12月期Q3");
    expect(globalDetails).toHaveTextContent("公式データシート");
    expect(container.textContent).toContain("2026年12月期はQ3まで公表済み");
    expect(container.textContent).toContain(
      "売上収益の2024年12月期Q1〜2026年12月期Q3四半期別推移",
    );
    expect(container.textContent).not.toContain("2026年度はQ2まで公表済み");
    expect(container.textContent).not.toContain("NTT");
  });

  it("セグメント帯は3区分・負のモバイル・2段照合を表示する", () => {
    const { container } = renderRakuten();
    const legend = screen.getByRole("list", { name: "セグメント凡例" });
    expect(within(legend).getAllByRole("listitem").map((li) => li.textContent)).toEqual([
      "インターネットサービス",
      "フィンテック",
      "モバイル",
    ]);
    expect(container.textContent).toContain("セグメント損益");
    expect(container.textContent).toContain("内部取引等");
    expect(container.textContent).toContain("2,272,728");
    expect(container.textContent).toContain("Non-GAAP営業利益");
    expect(container.textContent).toContain("126,942");
    expect(container.textContent).toContain("Non-GAAP調整");
    expect(container.textContent).toContain("IFRS営業利益");
    expect(container.textContent).toContain("89,924");
    expect(container.textContent).toContain("99,738");
    expect(container.textContent).toContain("外部顧客別のセグメント収益を開示していない");
    expect(container.textContent).not.toContain("外部顧客合計");
  });

  it("出典は楽天の短信と公式データシートと事業概要出典13件に dedup され、取得日が表示される", () => {
    const { container } = renderRakuten();
    const sourceLists = screen.getAllByRole("list", { name: "出典" });
    expect(sourceLists).toHaveLength(1);
    const links = within(sourceLists[0]!).getAllByRole("link");
    expect(links).toHaveLength(13);
    for (const link of links) {
      expect(link.getAttribute("href")).toContain("corp.rakuten.co.jp");
    }
    expect(
      within(sourceLists[0]!).getByRole("link", {
        name: "2026年12月期 第3四半期決算データシート（四半期Non-GAAP営業利益。FY26Q3ネットは短信と1百万円差）",
      }),
    ).toHaveAttribute(
      "href",
      "https://corp.rakuten.co.jp/investors/assets/doc/documents/26Q3Datasheet.xlsx",
    );
    expect(container.textContent).toContain("取得日: 2026-11-29");
  });
});
