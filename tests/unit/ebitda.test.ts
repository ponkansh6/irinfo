import { describe, expect, it } from "vitest";
import { companyPageEntries } from "@/lib/data/companies/company-registry";

describe("各社のEBITDA", () => {
  it("公表値、出典、四半期と4期平均を各社ページに渡す", () => {
    const expected = {
      ntt: [801400, 819500],
      rakuten: [79889, 123497],
      kddi: [431925, 494026],
      softbank: [471000, 557000],
    } as const;
    for (const entry of companyPageEntries) {
      const { series, movingAverageSeries } = entry.earnings.ebitda;
      const points = series[0].points;
      const [first, last] = expected[entry.slug as keyof typeof expected];
      expect(points[0].value).toBe(first);
      expect(points.at(-1)?.value).toBe(last);
      expect(series[0].sources?.length).toBeGreaterThan(0);
      expect(movingAverageSeries[0].points[2].value).toBeNull();
      expect(movingAverageSeries[0].points[3].value).toBe(points.slice(0, 4).reduce((sum, p) => sum + (p.value ?? 0), 0) / 4);
    }
  });
});
