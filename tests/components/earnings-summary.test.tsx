import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { EarningsSummaryView } from "@/components/earnings-summary/earnings-summary";
import {
  nttEarningsSummary,
  nttKessanSource,
} from "@/lib/data/companies/ntt";
import type { EarningsSummary } from "@/lib/data/schema";

describe("EarningsSummaryView", () => {
  it("renders the period caption and an accessible metrics table", () => {
    render(<EarningsSummaryView summary={nttEarningsSummary} />);

    expect(
      screen.getByRole("heading", { name: "決算概要", level: 2 }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(`${nttEarningsSummary.period.label} の主要指標`),
    ).toBeInTheDocument();

    const table = screen.getByRole("table");
    const columnHeaders = within(table).getAllByRole("columnheader");
    expect(columnHeaders.map((header) => header.textContent)).toEqual([
      "指標",
      "金額・比率",
      "前年同期比",
    ]);
    expect(columnHeaders.every((header) => header.getAttribute("scope") === "col")).toBe(true);

    const revenueRow = within(table).getByRole("rowheader", { name: "営業収益" });
    expect(revenueRow).toHaveAttribute("scope", "row");
    const revenueCell = within(revenueRow.closest("tr") as HTMLElement).getAllByRole("cell");
    expect(revenueCell[0]).toHaveTextContent("7,362,154百万円");
    expect(revenueCell[1]).toHaveTextContent("+8.7%");

    const incomeCell = within(
      within(table).getByRole("rowheader", { name: "営業利益" }).closest("tr") as HTMLElement,
    ).getAllByRole("cell");
    expect(incomeCell[0]).toHaveTextContent("830,073百万円");
    expect(incomeCell[1]).toHaveTextContent("-12.2%");

    const ratioCell = within(
      within(table).getByRole("rowheader", { name: "株主資本比率" }).closest("tr") as HTMLElement,
    ).getAllByRole("cell");
    expect(ratioCell[0]).toHaveTextContent("20.3%");
    expect(ratioCell[1]).toHaveTextContent("—");
  });

  it("renders the source citation and the missing-value footnote", () => {
    render(<EarningsSummaryView summary={nttEarningsSummary} />);

    expect(screen.getByText("— は未確定値または前年同期比の記載がない項目です。")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: nttKessanSource.label })).toHaveAttribute(
      "href",
      nttKessanSource.url,
    );
    expect(screen.getByText(nttKessanSource.retrievedAt)).toBeInTheDocument();
  });

  it("does not crash and shows a dash for unconfirmed values", () => {
    const summary: EarningsSummary = {
      ...nttEarningsSummary,
      metrics: [
        {
          key: "unconfirmed",
          label: "未確定の指標",
          value: null,
          unit: "百万円",
          yoyPercent: null,
          sourceUrl: nttKessanSource.url,
          retrievedAt: nttKessanSource.retrievedAt,
        },
      ],
    };

    render(<EarningsSummaryView summary={summary} />);

    const cells = within(screen.getByRole("table")).getAllByRole("cell");
    expect(cells.map((cell) => cell.textContent)).toEqual(["—", "—"]);
  });
});
