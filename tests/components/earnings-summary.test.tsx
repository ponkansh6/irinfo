import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { EarningsSummaryView } from "@/components/earnings-summary/earnings-summary";
import {
  nttEarningsSummary,
  nttFy2024InterimData,
  nttKessanSource,
} from "@/lib/data/companies/ntt";

describe("EarningsSummaryView", () => {
  it("3指標×3中間期のグラフを表示し、旧数値リストを残さない", () => {
    render(<EarningsSummaryView summary={nttEarningsSummary} />);

    expect(
      screen.getByRole("heading", { name: "決算概要", level: 2 }),
    ).toBeInTheDocument();
    expect(
      screen.getAllByRole("heading", { level: 3 }).map((heading) => heading.textContent),
    ).toEqual(["営業収益", "営業利益", "当社に帰属する中間利益"]);
    expect(screen.getAllByRole("table")).toHaveLength(3);
    expect(screen.getAllByRole("img")).toHaveLength(3);
    expect(screen.queryByText("前年同期")).toBeNull();
    expect(screen.queryByText("当期")).toBeNull();
    expect(screen.queryByText("前年同期比")).toBeNull();
    expect(screen.queryByText("+8.7%")).toBeNull();

    const revenueTable = screen.getByRole("table", { name: /営業収益/ });
    for (const value of ["6,590,625百万円", "6,772,713百万円", "7,362,154百万円"]) {
      expect(within(revenueTable).getByText(value)).toBeInTheDocument();
    }
  });

  it("グラフ対象外の指標を表示せず、2024と2026の出典を残す", () => {
    const { container } = render(
      <EarningsSummaryView summary={nttEarningsSummary} />,
    );

    expect(screen.queryByText("48,733,315百万円")).toBeNull();
    expect(screen.queryByText("20.3%")).toBeNull();
    expect(screen.queryByText("税引前中間利益")).toBeNull();

    const citations = screen.getAllByRole("link", { name: nttKessanSource.label });
    expect(citations).toHaveLength(1);
    expect(citations[0]).toHaveAttribute("href", nttKessanSource.url);

    const historyLinks = screen.getAllByRole("link", {
      name: nttFy2024InterimData.source.label,
    });
    expect(historyLinks).toHaveLength(3);
    expect(historyLinks[0]).toHaveAttribute("href", nttFy2024InterimData.source.url);
    const captions = Array.from(container.querySelectorAll("figcaption")).map(
      (caption) => caption.textContent ?? "",
    );
    expect(captions).toHaveLength(3);
    for (const caption of captions) {
      expect(caption).toContain(`取得日 ${nttFy2024InterimData.source.retrievedAt}`);
      expect(caption).toContain("単位: 百万円");
    }
  });
});
