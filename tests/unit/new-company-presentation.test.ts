import { expect, it } from "vitest";
import { newCompanyPresentations, newCompanyPresentationSchemas } from "@/lib/data/companies/new-company-presentation";

it("3社の見解は当期の2観点と自社資料のみを保持する", () => {
  for (const slug of ["hitachi", "nec", "fujitsu"] as const) {
    const item = newCompanyPresentations[slug];
    expect(item.comparison.map((viewpoint) => viewpoint.id)).toEqual(["stanceOnResults", "topics"]);
    expect(newCompanyPresentationSchemas[slug].safeParse(item.comparison).success).toBe(true);
    const invalid = structuredClone(item.comparison);
    invalid[0].current.source.url = newCompanyPresentations[slug === "nec" ? "hitachi" : "nec"].presentation.documentUrl;
    expect(newCompanyPresentationSchemas[slug].safeParse(invalid).success).toBe(false);
  }
});
