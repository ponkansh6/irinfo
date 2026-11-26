import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { EarningsSummaryView } from "@/components/earnings-summary/earnings-summary";
import {
  nttEarningsSummary,
  nttKessanSource,
} from "@/lib/data/companies/ntt";

describe("EarningsSummaryView", () => {
  it("旧表を廃し、3指標のグラフと数値・前年比を表示する", () => {
    render(<EarningsSummaryView summary={nttEarningsSummary} />);

    expect(
      screen.getByRole("heading", { name: "決算概要", level: 2 }),
    ).toBeInTheDocument();
    expect(screen.getByText(/2026年度 第2四半期（中間期）/)).toBeInTheDocument();
    expect(
      screen.getAllByRole("heading", { level: 3 }).map((heading) => heading.textContent),
    ).toEqual(["営業収益", "営業利益", "当社に帰属する中間利益"]);

    expect(screen.queryByRole("table")).toBeNull();
    expect(screen.queryByText(`${nttEarningsSummary.period.label} の主要指標`)).toBeNull();
    expect(
      screen.queryByText("— は未確定値または前年同期比の記載がない項目です。"),
    ).toBeNull();

    for (const text of [
      "6,772,713百万円",
      "7,362,154百万円",
      "+8.7%",
      "945,029百万円",
      "830,073百万円",
      "-12.2%",
      "595,651百万円",
      "500,193百万円",
      "-16.0%",
    ]) {
      expect(screen.getByText(text)).toBeInTheDocument();
    }
  });

  it("グラフ対象外の指標は表示せず、出典はセクションに1回だけ表示する", () => {
    render(<EarningsSummaryView summary={nttEarningsSummary} />);

    expect(screen.queryByText("48,733,315百万円")).toBeNull();
    expect(screen.queryByText("20.3%")).toBeNull();
    expect(screen.queryByText("税引前中間利益")).toBeNull();

    const citations = screen.getAllByRole("link", { name: nttKessanSource.label });
    expect(citations).toHaveLength(1);
    expect(citations[0]).toHaveAttribute("href", nttKessanSource.url);
    expect(screen.getByText(nttKessanSource.retrievedAt)).toBeInTheDocument();
  });
});
