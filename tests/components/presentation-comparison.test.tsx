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
    expect(within(details as HTMLElement).getAllByRole("link").length).toBeGreaterThan(1);
    expect(container.textContent).not.toContain("当期（当期）");
  });

  it("楽天の当期説明は事業上の背景を示し、図表で説明する利益ブリッジを繰り返さない", () => {
    const { container } = render(
      <PresentationComparison comparison={rakutenPresentationComparison} presentation={rakutenPresentation} />,
    );

    expect(container.textContent).toContain("インターネットサービス");
    expect(container.textContent).not.toContain("金融損益");
    expect(container.textContent).not.toContain("税金費用");
    expect(container.textContent).not.toContain("今後の予想スタンス");
    expect(container.textContent).not.toContain("通期黒字化を目指す新ガイダンス");
  });
});
