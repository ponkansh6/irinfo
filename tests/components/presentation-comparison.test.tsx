import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PresentationComparison } from "@/components/presentation-comparison/presentation-comparison";
import { presentationComparison } from "@/lib/data/presentation-comparison";
import { nttPresentation } from "@/lib/data/companies/ntt";
import { rakutenPresentation } from "@/lib/data/companies/rakuten";
import { rakutenPresentationComparison } from "@/lib/data/companies/rakuten-presentation-comparison";

describe("PresentationComparison", () => {
  it("当期の見解とトピックだけを表示し、参考資料に資料と出典を載せる", () => {
    const { container } = render(
      <PresentationComparison comparison={presentationComparison} presentation={nttPresentation} />,
    );

    expect(screen.getByRole("heading", { level: 2, name: "当期の見解とトピック" })).toBeInTheDocument();
    expect(
      screen
        .getAllByRole("heading", { level: 3 })
        .filter((heading) => heading.id.startsWith("presentation-comparison-"))
        .map((heading) => heading.textContent),
    ).toEqual(["決算に対する会社スタンス", "注目トピック"]);
    expect(container.textContent).not.toContain("前期");
    expect(container.textContent).not.toContain("予想スタンス");
    expect(container.textContent).not.toContain("前期と当期");

    const details = screen.getByText("参考資料").closest("details");
    expect(details).not.toBeNull();
    fireEvent.click(within(details as HTMLElement).getByText("参考資料"));
    expect(within(details as HTMLElement).getByText(nttPresentation.title)).toBeInTheDocument();
    expect(within(details as HTMLElement).getByRole("link", { name: "公式資料を開く（PDF）" })).toHaveAttribute(
      "href",
      nttPresentation.documentUrl,
    );
    expect(within(details as HTMLElement).getByRole("heading", { name: "見解とトピックの出典" })).toBeInTheDocument();
    const sourceLinks = within(details as HTMLElement).getAllByRole("link").map((link) => link.getAttribute("href"));
    for (const { current } of presentationComparison) {
      expect(sourceLinks).toContain(current.source.url);
      for (const source of current.additionalSources ?? []) {
        expect(sourceLinks).toContain(source.url);
      }
    }
    expect(container.textContent).not.toContain("当期（当期）");
    const disclosures = Array.from(container.querySelectorAll<HTMLDetailsElement>("details")).filter(
      (details) => details.querySelector("summary")?.textContent === "論点の詳細を見る",
    );
    expect(disclosures).toHaveLength(
      presentationComparison.filter(({ current }) => current.blocks.length > 0 || current.note).length,
    );
    expect(disclosures.every((disclosure) => !disclosure.open)).toBe(true);
    expect(screen.getAllByText("論点の詳細を見る")).toHaveLength(disclosures.length);
    const firstDetailHeading = within(disclosures[0]).getAllByRole("heading", { level: 5 })[0];
    expect(firstDetailHeading).not.toBeVisible();
    expect(container.textContent).toContain(presentationComparison[0].current.lead[0].text);
    fireEvent.click(screen.getAllByText("論点の詳細を見る")[0]);
    expect(disclosures[0].open).toBe(true);
    expect(firstDetailHeading).toBeVisible();
  });

  it("楽天の構造化説明と質疑応答を含む出典を表示する", () => {
    const { container } = render(
      <PresentationComparison comparison={rakutenPresentationComparison} presentation={rakutenPresentation} />,
    );

    const disclosures = Array.from(container.querySelectorAll<HTMLDetailsElement>("details")).filter(
      (details) => details.querySelector("summary")?.textContent === "論点の詳細を見る",
    );
    expect(disclosures).toHaveLength(
      rakutenPresentationComparison.filter(({ current }) => current.blocks.length > 0 || current.note).length,
    );
    expect(disclosures.every((disclosure) => !disclosure.open)).toBe(true);
    expect(container.textContent).toContain(rakutenPresentationComparison[0].current.lead[0].text);
    expect(container.textContent).not.toContain("今後の予想スタンス");

    const details = screen.getByText("参考資料").closest("details");
    expect(details).not.toBeNull();
    fireEvent.click(within(details as HTMLElement).getByText("参考資料"));
    const sourceLinks = within(details as HTMLElement).getAllByRole("link").map((link) => link.getAttribute("href"));
    for (const { current } of rakutenPresentationComparison) {
      expect(sourceLinks).toContain(current.source.url);
      for (const source of current.additionalSources ?? []) {
        expect(sourceLinks).toContain(source.url);
      }
    }
  });
});
