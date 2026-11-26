import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PresentationList } from "@/components/presentation-list/presentation-list";
import {
  nttPresentation,
  nttPresentationSource,
} from "@/lib/data/companies/ntt";

describe("PresentationList", () => {
  it("shows the presentation highlights, date and official document link", () => {
    render(<PresentationList presentation={nttPresentation} />);

    expect(
      screen.getByRole("heading", { name: "決算プレゼンテーション", level: 2 }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: nttPresentation.title, level: 3 }),
    ).toBeInTheDocument();
    expect(screen.getByText(/公開日/)).toBeInTheDocument();
    expect(screen.getByText(nttPresentation.publishedAt)).toHaveAttribute(
      "dateTime",
      nttPresentation.publishedAt,
    );

    for (const point of nttPresentation.summaryPoints) {
      expect(screen.getByText(point.text)).toBeInTheDocument();
    }

    const documentLink = screen.getByRole("link", { name: "公式資料を開く（PDF）" });
    expect(documentLink).toHaveAttribute("href", nttPresentation.documentUrl);
    expect(documentLink).toHaveAttribute("target", "_blank");
    expect(documentLink).toHaveAttribute("rel", "noopener noreferrer");

    expect(
      screen.getByRole("link", { name: nttPresentationSource.label }),
    ).toBeInTheDocument();
  });

  it("renders an empty state when there are no highlights", () => {
    render(
      <PresentationList presentation={{ ...nttPresentation, summaryPoints: [] }} />,
    );

    expect(screen.getByText("要点は含まれていません。")).toBeInTheDocument();
  });
});
