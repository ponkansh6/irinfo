import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { SourceCitation } from "@/components/source-citation/source-citation";
import { nttKessanSource } from "@/lib/data/companies/ntt";

describe("SourceCitation", () => {
  it("shows the source link and retrieval date", () => {
    render(<SourceCitation source={nttKessanSource} />);

    const link = screen.getByRole("link", { name: nttKessanSource.label });
    expect(link).toHaveAttribute("href", nttKessanSource.url);
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
    expect(screen.getByText(/取得日/)).toBeInTheDocument();
    expect(screen.getByText(nttKessanSource.retrievedAt)).toHaveAttribute(
      "dateTime",
      nttKessanSource.retrievedAt,
    );
  });
});
