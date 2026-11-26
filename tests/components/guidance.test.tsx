import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { GuidanceView } from "@/components/guidance/guidance";
import {
  nttDividendGuidance,
  nttForecastGuidance,
  nttKessanSource,
} from "@/lib/data/companies/ntt";

describe("GuidanceView", () => {
  it("通期業績予想を決算概要と同じ表形式と出典で表示する", () => {
    render(
      <GuidanceView
        title="通期業績予想"
        caption="2026年度 第2四半期（中間期） の通期業績予想"
        items={nttForecastGuidance}
        sources={[nttKessanSource]}
      />,
    );

    expect(
      screen.getByRole("heading", { name: "通期業績予想", level: 2 }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("2026年度 第2四半期（中間期） の通期業績予想"),
    ).toBeInTheDocument();

    const table = screen.getByRole("table");
    expect(
      within(table)
        .getAllByRole("columnheader")
        .map((header) => header.textContent),
    ).toEqual(["指標", "金額・比率"]);

    const revenueRow = within(table).getByRole("rowheader", {
      name: "通期営業収益予想",
    });
    expect(revenueRow).toHaveAttribute("scope", "row");
    expect(
      within(revenueRow.closest("tr") as HTMLElement).getByRole("cell"),
    ).toHaveTextContent("15,080,000百万円");

    expect(
      within(
        within(table)
          .getByRole("rowheader", { name: "通期基本的1株当たり当期利益予想" })
          .closest("tr") as HTMLElement,
      ).getByRole("cell"),
    ).toHaveTextContent("12.20円");

    expect(screen.getByRole("link", { name: nttKessanSource.label })).toHaveAttribute(
      "href",
      nttKessanSource.url,
    );
    expect(screen.getByText(nttKessanSource.retrievedAt)).toBeInTheDocument();
  });

  it("中間配当と年間配当予想を小数2桁で表示する", () => {
    render(
      <GuidanceView
        title="配当"
        caption="2026年度 第2四半期（中間期） の配当"
        items={nttDividendGuidance}
        sources={[nttKessanSource]}
      />,
    );

    expect(
      screen.getByRole("heading", { name: "配当", level: 2 }),
    ).toBeInTheDocument();

    const table = screen.getByRole("table");
    expect(
      within(
        within(table)
          .getByRole("rowheader", { name: "中間配当" })
          .closest("tr") as HTMLElement,
      ).getByRole("cell"),
    ).toHaveTextContent("2.70円");
    expect(
      within(
        within(table)
          .getByRole("rowheader", { name: "年間配当予想" })
          .closest("tr") as HTMLElement,
      ).getByRole("cell"),
    ).toHaveTextContent("5.40円");
  });
});
