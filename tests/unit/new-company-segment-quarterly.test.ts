import { expect, it } from "vitest";
import { companyPageEntries } from "@/lib/data/companies/company-registry";
import { newCompanySegmentQuarterlySeries } from "@/lib/data/companies/new-company-segment-quarterly";

function seriesFor(company: "hitachi" | "nec" | "fujitsu", suffix: string) {
  return newCompanySegmentQuarterlySeries[company].series.find(({ key }) => key.endsWith(suffix))!;
}

function averageFor(company: "hitachi" | "nec" | "fujitsu", suffix: string) {
  return newCompanySegmentQuarterlySeries[company].movingAverageSeries.find(({ key }) => key.endsWith(suffix))!;
}

it("日立のAdjusted EBITA四半期系列を円単位と出典付きで表示範囲へ変換する", () => {
  const digital = seriesFor("hitachi", "digital");
  expect(digital.points).toHaveLength(6);
  expect(digital.points[0]).toMatchObject({ periodId: "fy2025-q1", value: 71_400, unit: "百万円" });
  expect(digital.points[5]).toMatchObject({ periodId: "fy2026-q2", value: 125_900 });
  expect(digital.sources?.[0].url).toContain("2026_2Qsup.xlsx");
  expect(averageFor("hitachi", "digital").points[2].value).toBeNull();
  expect(averageFor("hitachi", "digital").points[3].value).toBe(119_225);
});

it("NECの指標定義変更をまたぐ4期MAは混在させずに欠測にする", () => {
  const itServices = seriesFor("nec", "itServices");
  expect(itServices.points[1]).toMatchObject({ periodId: "fy2025-q2", value: 78_900 });
  expect(itServices.points[3]).toMatchObject({ periodId: "fy2025-q4", value: 141_000 });
  expect(itServices.points[4]).toMatchObject({ periodId: "fy2026-q1", value: 57_800 });
  const average = averageFor("nec", "itServices");
  expect(average.points[3].value).toBe(84_175);
  expect(average.points[4].value).toBeNull();
  expect(itServices.note).toContain("会社の利益指標が変わった");
});

it("富士通の四半期別セグメント利益は決算概要の億円値を換算して接続する", () => {
  const hardware = seriesFor("fujitsu", "hardware");
  expect(hardware.points[5]).toMatchObject({ periodId: "fy2026-q2", value: 8_200 });
  expect(hardware.sources?.[0].url).toContain("2026Q2-Financial-Summary-ja.pdf");
  expect(averageFor("fujitsu", "hardware").points[3].value).toBe(16_700);
});

it("3社の詳細ページエントリにセグメント四半期系列を接続する", () => {
  for (const slug of ["hitachi", "nec", "fujitsu"] as const) {
    const entry = companyPageEntries.find((item) => item.slug === slug)!;
    expect(entry.earnings.segmentQuarterlySeries?.length).toBeGreaterThan(0);
    expect(entry.earnings.segmentQuarterlyMovingAverageSeries?.length).toBe(entry.earnings.segmentQuarterlySeries?.length);
  }
});
