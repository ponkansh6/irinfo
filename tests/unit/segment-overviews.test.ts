import { expect, it } from "vitest";
import { companyPageEntries } from "@/lib/data/companies/company-registry";
import { segmentOverviews } from "@/lib/data/companies/segment-overviews";

it("20事業すべてに最新構成期の事業概要と出典が付く", () => {
  const displayed: string[] = [];
  for (const entry of companyPageEntries) {
    const current = entry.earnings.segmentComposition.periods[1];
    for (const series of entry.earnings.segmentQuarterlySeries ?? []) {
      displayed.push(series.key);
      const overview = series.segmentOverview;
      expect(overview, `${entry.slug} ${series.key}`).toBeDefined();
      expect(overview!.periodId).toBe(current.periodId);
      expect(overview!.periodLabel).toBe(current.periodLabel);
      expect(overview!.business.length).toBeGreaterThan(20);
      expect(overview!.sources.length).toBeGreaterThanOrEqual(1);
      for (const source of overview!.sources) {
        expect(source.url).toMatch(/^https:\/\//);
        expect(source.retrievedAt).toBe("2026-12-30");
      }
      if (overview!.members.kind === "unconfirmed") {
        expect(overview!.members.note).toContain("確認できません");
      } else {
        expect(overview!.members.items.length).toBeGreaterThanOrEqual(1);
        expect(overview!.members.items.length).toBeLessThanOrEqual(3);
        for (const item of overview!.members.items) expect(item.name.length).toBeGreaterThan(0);
      }
    }
    for (const moving of entry.earnings.segmentQuarterlyMovingAverageSeries ?? []) {
      expect("segmentOverview" in moving).toBe(false);
    }
  }
  expect(displayed).toHaveLength(20);
  expect(Object.keys(segmentOverviews).sort()).toEqual([...displayed].sort());
});

it("NEC社会インフラは事業部門、日立コネクティブは移管後の範囲で示す", () => {
  expect(segmentOverviews["nec-segment-socialInfrastructure"].members.kind).toBe("divisions");
  expect(segmentOverviews["hitachi-segment-connective"].scopeNote).toContain("移管");
  expect(segmentOverviews["rakuten-segment-mobile"].periodId).toBe("fy2026-q3");
});
