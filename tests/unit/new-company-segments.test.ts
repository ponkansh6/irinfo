import { expect, it } from "vitest";
import { newCompanySegmentViews } from "@/lib/data/companies/new-company-segments";

it("3社の当期の外部売上とセグメント利益を各社公表額に照合する", () => {
  const expectations = { hitachi: [5_614_028, 699_651], nec: [1_753_857, 188_298], fujitsu: [1_626_358, 113_961] } as const;
  for (const slug of ["hitachi", "nec", "fujitsu"] as const) {
    const current = newCompanySegmentViews[slug].periods[1];
    expect(current.bands[0].netTotal).toBe(expectations[slug][0]);
    expect(current.bands[1].netTotal).toBe(expectations[slug][1]);
    expect(current.periodId).toBe("fy2026-q2");
  }
});
