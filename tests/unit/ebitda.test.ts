import { describe, expect, it } from "vitest";
import { companyPageEntries } from "@/lib/data/companies/company-registry";

describe("各社のEBITDA", () => {
  it("公表値、出典、四半期と4期平均を各社ページに渡す", () => {
    const expected = {
      ntt: [815300, 819500],
      rakuten: [52766, 123497],
      kddi: [445208, 494026],
      softbank: [460600, 557000],
    } as const;
    for (const entry of companyPageEntries.filter((entry) => entry.slug in expected)) {
      const { series, movingAverageSeries } = entry.earnings.ebitda;
      const points = series[0].points;
      const [first, last] = expected[entry.slug as keyof typeof expected];
      const historical = { ntt: [815300, 870300, 866900, 686800], rakuten: [52766, 66791, 92184, 114298], kddi: [445208, 462991, 458904, 434983], softbank: [460600, 475800, 435400, 381300] } as const;
      expect(points.slice(0, 4).map((point) => point.value)).toEqual(historical[entry.slug as keyof typeof historical]);
      expect(points[0].periodId).toBe("fy2024-q1");
      expect(points[0].value).toBe(first);
      expect(points.at(-1)?.value).toBe(last);
      expect(series[0].sources?.length).toBeGreaterThan(0);
      expect(movingAverageSeries[0].points[2].value).toBeNull();
      expect(movingAverageSeries[0].points[3].value).toBe(points.slice(0, 4).reduce((sum, p) => sum + (p.value ?? 0), 0) / 4);
    }
  });
});
