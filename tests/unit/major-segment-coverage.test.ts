import { expect, it } from "vitest";
import { companyPageEntries } from "@/lib/data/companies/company-registry";

const expected: Record<string, string[]> = {
  ntt: ["ntt-segment-totalIct", "ntt-segment-globalSolutions", "ntt-segment-regionalCommunications"],
  rakuten: ["rakuten-segment-internetService", "rakuten-segment-fintech", "rakuten-segment-mobile"],
  kddi: ["kddi-segment-telecomCore", "kddi-segment-personalGrowth"],
  softbank: ["softbank-segment-consumer", "softbank-segment-enterprise", "softbank-segment-distribution", "softbank-segment-mediaEc"],
  hitachi: ["hitachi-segment-digital", "hitachi-segment-energy", "hitachi-segment-mobility", "hitachi-segment-connective"],
  nec: ["nec-segment-itServices", "nec-segment-socialInfrastructure"],
  fujitsu: ["fujitsu-segment-services", "fujitsu-segment-hardware"],
};

it("7社の事業別利益は売上高10%以上の20本だけを表示する", () => {
  let total = 0;
  for (const entry of companyPageEntries) {
    const standalone = entry.earnings.segmentQuarterlySeries ?? [];
    const moving = entry.earnings.segmentQuarterlyMovingAverageSeries ?? [];
    expect(standalone.map((s) => s.key), entry.slug).toEqual(expected[entry.slug]);
    expect(moving.map((s) => s.key), entry.slug).toEqual(expected[entry.slug]);
    total += standalone.length;
    for (const [index, s] of standalone.entries()) {
      expect(s.points.some((p) => p.value !== null), `${entry.slug} ${s.key}`).toBe(true);
      expect(moving[index].points.map((p) => p.periodId)).toEqual(s.points.map((p) => p.periodId));
    }
  }
  expect(total).toBe(20);
});
