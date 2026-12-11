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
      "前期と当期の見解",
    ]);
    expect(screen.queryByRole("heading", { name: "決算プレゼンテーション", level: 2 })).toBeNull();
    expect(screen.queryByText("通期業績予想")).toBeNull();
    expect(screen.queryByText("配当")).toBeNull();
    expect(screen.getAllByRole("table")).toHaveLength(7);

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

  it("provides in-page links to each existing section heading", async () => {
    const { container } = render(
      await CompanyPage({ params: Promise.resolve({ slug: "ntt" }) }),
    );
    const navigation = screen.getByRole("navigation", { name: "ページ内目次" });
    const expectedSections = [
      ["グラフ", "earnings-summary-heading"],
      ["前期と当期の見解", "presentation-comparison-heading"],
    ];

    for (const [label, headingId] of expectedSections) {
      expect(
        within(navigation).getByRole("link", { name: label }),
      ).toHaveAttribute("href", `#${headingId}`);
      expect(container.querySelectorAll(`#${headingId}`)).toHaveLength(1);
      expect(container.querySelector(`#${headingId}`)?.tagName).toBe("H2");
    }
  });
});
