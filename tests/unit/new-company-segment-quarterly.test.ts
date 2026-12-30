import { expect, it } from "vitest";
import { companyPageEntries } from "@/lib/data/companies/company-registry";
import { buildNewCompanySegmentQuarterly, newCompanySegmentQuarterlySeries } from "@/lib/data/companies/new-company-segment-quarterly";

function seriesFor(company: "hitachi" | "nec" | "fujitsu", suffix: string) {
  return newCompanySegmentQuarterlySeries[company].series.find(({ key }) => key.endsWith(suffix))!;
}
function averageFor(company: "hitachi" | "nec" | "fujitsu", suffix: string) {
  return newCompanySegmentQuarterlySeries[company].movingAverageSeries.find(({ key }) => key.endsWith(suffix))!;
}
const at = (points: readonly { periodId: string; value: number | null }[], periodId: string) =>
  points.find((point) => point.periodId === periodId)?.value;

it("日立の対象2事業は移管前の旧区分でFY25 Q1〜Q3の4期MAを補い、範囲を明示する", () => {
  const digital = seriesFor("hitachi", "digital");
  expect(digital.points).toHaveLength(10);
  expect(at(digital.points, "fy2024-q1")).toBe(78_700);
  // 単独表示は移管後範囲の組替値のまま（旧区分の66,400を含めない）
  expect(at(digital.points, "fy2025-q1")).toBe(71_400);
  expect(at(digital.points, "fy2025-q2")).toBe(118_100);
  expect(at(digital.points, "fy2026-q2")).toBe(125_900);
  expect(digital.sources?.some(({ url }) => url.includes("2026_2Qsup.xlsx"))).toBe(true);
  expect(digital.sources?.some(({ label }) => label.includes("2024年度・2025年度") && label.includes("P4") && label.includes("P6,7"))).toBe(true);
  expect(new Set(digital.sources?.map(({ url }) => url)).size).toBe(digital.sources?.length);

  const expected: Record<string, Record<string, number>> = {
    digital: { "fy2024-q4": 98_500, "fy2025-q1": 95_425, "fy2025-q2": 100_300, "fy2025-q3": 103_550, "fy2025-q4": 119_225 },
    connective: { "fy2024-q4": 86_300, "fy2025-q1": 85_525, "fy2025-q2": 89_500, "fy2025-q3": 89_950, "fy2025-q4": 85_025 },
  };
  for (const [suffix, values] of Object.entries(expected)) {
    const average = averageFor("hitachi", suffix);
    for (const [periodId, value] of Object.entries(values)) {
      expect(at(average.points, periodId), `${suffix} ${periodId}`).toBe(value);
    }
    expect(average.points.filter((point) => point.value !== null)).toHaveLength(7);
    expect(average.points.slice(0, 3).every((point) => point.value === null)).toBe(true);
    const scope = (periodId: string) => average.points.find((point) => point.periodId === periodId)?.scopeLabel;
    expect(scope("fy2024-q3")).toBeUndefined();
    expect(scope("fy2024-q4")).toBe("移管前");
    expect(scope("fy2025-q3")).toBe("移管前");
    expect(scope("fy2025-q4")).toBe("移管後");
    expect(scope("fy2026-q2")).toBe("移管後");
  }
  expect(at(seriesFor("hitachi", "connective").points, "fy2025-q1")).toBe(63_200);
  // 対象外は従来どおり: エナジー・モビリティは境界なし、全社及び消去は境界をまたぐ窓が欠測
  expect(at(averageFor("hitachi", "energy").points, "fy2025-q1")).toBe((44_200 + 67_900 + 75_900 + 78_400) / 4);
  expect(at(averageFor("hitachi", "mobility").points, "fy2025-q1")).not.toBeNull();
  expect(at(averageFor("hitachi", "corporate").points, "fy2025-q1")).toBeNull();
  expect(at(averageFor("hitachi", "corporate").points, "fy2025-q3")).toBeNull();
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


it("旧区分MAは全該当期が揃う場合だけ計算し、0と負値を有効にする", () => {
  const rows = Array.from({ length: 10 }, (_, index) => ({ a: index + 1, b: 10 }));
  const buildWith = (values: Record<string, Record<string, number>>) => buildNewCompanySegmentQuarterly("hitachi", {
    rows,
    labels: { a: "A", b: "B" },
    note: "",
    sources: [],
    boundaryAfter: { a: "fy2024-q4", b: "fy2024-q4" },
    legacy: { values, beforeLabel: "旧", afterLabel: "新", note: "範囲注記" },
  });
  const full = buildWith({
    "fy2025-q1": { a: 0 }, "fy2025-q2": { a: -4 }, "fy2025-q3": { a: 8 },
  });
  const a = full.movingAverageSeries.find(({ key }) => key.endsWith("-a"))!;
  expect(at(a.points, "fy2025-q1")).toBe((2 + 3 + 4 + 0) / 4);
  expect(at(a.points, "fy2025-q2")).toBe((3 + 4 + 0 - 4) / 4);
  expect(at(a.points, "fy2025-q3")).toBe((4 + 0 - 4 + 8) / 4);
  expect(a.points.find((point) => point.periodId === "fy2025-q3")?.scopeLabel).toBe("旧");
  expect(a.points.find((point) => point.periodId === "fy2025-q4")?.scopeLabel).toBe("新");
  // 別キーだけの旧区分では対象キーを補わない
  const b = full.movingAverageSeries.find(({ key }) => key.endsWith("-b"))!;
  expect(at(b.points, "fy2025-q1")).toBeNull();
  expect(b.scopeNote).toBeUndefined();
  // 1点欠落したら、その点を含む窓は新区分へフォールバックせず欠測
  const missing = buildWith({ "fy2025-q1": { a: 0 }, "fy2025-q3": { a: 8 } });
  const missingA = missing.movingAverageSeries.find(({ key }) => key.endsWith("-a"))!;
  expect(at(missingA.points, "fy2025-q1")).toBe((2 + 3 + 4 + 0) / 4);
  expect(at(missingA.points, "fy2025-q2")).toBeNull();
  expect(at(missingA.points, "fy2025-q3")).toBeNull();
});
