import { expect, it } from "vitest";
import { companyPageEntries } from "@/lib/data/companies/company-registry";
import { newCompanySegmentQuarterlySeries } from "@/lib/data/companies/new-company-segment-quarterly";

function seriesFor(company: "hitachi" | "nec" | "fujitsu", suffix: string) {
  return newCompanySegmentQuarterlySeries[company].series.find(({ key }) => key.endsWith(suffix))!;
}
function averageFor(company: "hitachi" | "nec" | "fujitsu", suffix: string) {
  return newCompanySegmentQuarterlySeries[company].movingAverageSeries.find(({ key }) => key.endsWith(suffix))!;
}
const at = (points: readonly { periodId: string; value: number | null }[], periodId: string) =>
  points.find((point) => point.periodId === periodId)?.value;

it("日立のAdjusted EBITAはFY24へ延長し、範囲変更をまたぐMAは欠測にする", () => {
  const digital = seriesFor("hitachi", "digital");
  expect(digital.points).toHaveLength(10);
  expect(at(digital.points, "fy2024-q1")).toBe(78_700);
  expect(at(digital.points, "fy2025-q1")).toBe(71_400);
  expect(at(digital.points, "fy2026-q2")).toBe(125_900);
  expect(digital.sources?.some(({ url }) => url.includes("2026_2Qsup.xlsx"))).toBe(true);
  const average = averageFor("hitachi", "digital");
  // FY24内（旧範囲）のMAは計算し、FY25（組替後範囲）との境界をまたぐ窓は欠測
  expect(at(average.points, "fy2024-q4")).toBe((78_700 + 90_400 + 95_700 + 129_200) / 4);
  expect(at(average.points, "fy2025-q1")).toBeNull();
  expect(at(average.points, "fy2025-q3")).toBeNull();
  expect(at(average.points, "fy2025-q4")).toBe(119_225);
  // 範囲変更のないエナジーは境界をまたいでもMAを計算する
  expect(at(averageFor("hitachi", "energy").points, "fy2025-q1")).toBe((44_200 + 67_900 + 75_900 + 78_400) / 4);
});

it("NECはFY24組替値を追加し、定義変更をまたぐ4期MAは欠測にする", () => {
  const itServices = seriesFor("nec", "itServices");
  expect(itServices.points).toHaveLength(10);
  expect(at(itServices.points, "fy2024-q1")).toBe(11_600);
  // FY25-Q2単独78,900を再差分しない
  expect(at(itServices.points, "fy2025-q2")).toBe(78_900);
  expect(at(itServices.points, "fy2026-q1")).toBe(57_800);
  const average = averageFor("nec", "itServices");
  expect(at(average.points, "fy2024-q4")).toBe((11_600 + 44_600 + 62_700 + 132_900) / 4);
  expect(at(average.points, "fy2025-q4")).toBe(84_175);
  expect(at(average.points, "fy2026-q1")).toBeNull();
  expect(at(average.points, "fy2026-q2")).toBeNull();
  expect(itServices.note).toContain("会社の利益指標が変わった");
});

it("富士通はFY24単独値を追加し、最新6期の値を変えない", () => {
  const hardware = seriesFor("fujitsu", "hardware");
  expect(hardware.points).toHaveLength(10);
  expect(at(hardware.points, "fy2024-q1")).toBe(-3_600);
  expect(at(hardware.points, "fy2025-q3")).toBe(24_500);
  expect(at(hardware.points, "fy2026-q2")).toBe(8_200);
  expect(hardware.sources?.some(({ url }) => url.includes("2026Q2-Financial-Summary-ja.pdf"))).toBe(true);
  expect(at(averageFor("fujitsu", "hardware").points, "fy2025-q4")).toBe(16_700);
  expect(at(averageFor("fujitsu", "services").points, "fy2024-q4")).toBe((34_900 + 53_700 + 72_800 + 128_400) / 4);
});

it("3社の詳細ページエントリにセグメント四半期系列を接続する", () => {
  for (const slug of ["hitachi", "nec", "fujitsu"] as const) {
    const entry = companyPageEntries.find((item) => item.slug === slug)!;
    expect(entry.earnings.segmentQuarterlySeries?.length).toBeGreaterThan(0);
    expect(entry.earnings.segmentQuarterlyMovingAverageSeries?.length).toBe(entry.earnings.segmentQuarterlySeries?.length);
    expect(entry.earnings.segmentQuarterlySeries?.[0]?.chart.rangeLabel).toBe("2024年度Q1〜2026年度Q2");
  }
});
