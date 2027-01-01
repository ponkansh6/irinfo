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
    expect(average.scopeNote).toContain("新区分・新定義（持分法損益を含まないAdjusted EBITA）の四半期値を会社資料で確認できていないため");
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

it("NECは組替後の過去値で先頭と直近の4期MAを回復し、基準を明示する", () => {
  const itServices = seriesFor("nec", "itServices");
  expect(itServices.points).toHaveLength(10);
  expect(at(itServices.points, "fy2024-q1")).toBe(11_600);
  // FY25-Q2単独78,900を再差分しない
  expect(at(itServices.points, "fy2025-q2")).toBe(78_900);
  expect(at(itServices.points, "fy2026-q1")).toBe(57_800);
  const average = averageFor("nec", "itServices");
  // 先頭: 2025年度セグメント・調整後営業利益のFY23 Q2〜Q4組替値（37,200/44,300/96,500）
  expect(at(average.points, "fy2024-q1")).toBe(47_400);
  expect(at(average.points, "fy2024-q2")).toBe(49_250);
  expect(at(average.points, "fy2024-q3")).toBe(53_850);
  expect(at(average.points, "fy2024-q4")).toBe((11_600 + 44_600 + 62_700 + 132_900) / 4);
  expect(at(average.points, "fy2025-q4")).toBe(84_175);
  // 直近: 2026年度セグメント・Non-GAAPのFY25 Q2〜Q4組替値（82,400/82,100/153,900）
  expect(at(average.points, "fy2026-q1")).toBe(94_050);
  expect(at(average.points, "fy2026-q2")).toBe(99_100);
  expect(average.points.every((point) => point.value !== null)).toBe(true);
  const scope = (periodId: string) => average.points.find((point) => point.periodId === periodId)?.scopeLabel;
  expect(scope("fy2024-q1")).toBe("調整後");
  expect(scope("fy2025-q4")).toBe("調整後");
  expect(scope("fy2026-q1")).toBe("Non-GAAP");
  expect(scope("fy2026-q2")).toBe("Non-GAAP");
  const social = averageFor("nec", "socialInfrastructure");
  expect(at(social.points, "fy2024-q1")).toBe(10_600);
  expect(at(social.points, "fy2024-q2")).toBe(10_925);
  expect(at(social.points, "fy2024-q3")).toBe(16_650);
  expect(at(social.points, "fy2026-q1")).toBe(16_600);
  expect(at(social.points, "fy2026-q2")).toBe(19_000);
  expect(itServices.note).toContain("会社の利益指標が変わった");
  expect(itServices.sources?.some(({ url }) => url.includes("202607/images/1001-01-01.pdf"))).toBe(true);
  expect(itServices.sources?.some(({ url }) => url.includes("202507/images/1802-01-01.pdf"))).toBe(true);
});

it("富士通はFY23組替値で先頭の4期MAを回復し、最新6期の値を変えない", () => {
  const hardware = seriesFor("fujitsu", "hardware");
  expect(hardware.points).toHaveLength(10);
  expect(at(hardware.points, "fy2024-q1")).toBe(-3_600);
  expect(at(hardware.points, "fy2025-q3")).toBe(24_500);
  expect(at(hardware.points, "fy2026-q2")).toBe(8_200);
  expect(hardware.sources?.some(({ url }) => url.includes("2026Q2-Financial-Summary-ja.pdf"))).toBe(true);
  expect(at(averageFor("fujitsu", "hardware").points, "fy2025-q4")).toBe(16_700);
  expect(at(averageFor("fujitsu", "services").points, "fy2024-q4")).toBe((34_900 + 53_700 + 72_800 + 128_400) / 4);
  // 先頭: FY24決算概要55頁のFY23四半期列（継続事業・調整後営業利益）
  expect(at(averageFor("fujitsu", "services").points, "fy2024-q1")).toBe(62_750);
  expect(at(averageFor("fujitsu", "services").points, "fy2024-q2")).toBe(65_550);
  expect(at(averageFor("fujitsu", "services").points, "fy2024-q3")).toBe(70_550);
  expect(at(averageFor("fujitsu", "hardware").points, "fy2024-q1")).toBe(19_325);
  expect(at(averageFor("fujitsu", "hardware").points, "fy2024-q2")).toBe(17_325);
  expect(at(averageFor("fujitsu", "hardware").points, "fy2024-q3")).toBe(15_175);
  expect(averageFor("fujitsu", "services").points.every((point) => point.value !== null)).toBe(true);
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


it("計算専用履歴で表示開始期の4期MAを計算し、欠けた窓だけ欠測にする", () => {
  const rows = [{ a: 40 }, { a: 50 }, { a: 60 }, { a: 70 }, { a: 80 }, { a: 90 }, { a: 100 }, { a: 110 }, { a: 120 }, { a: 130 }];
  const buildWith = (history: Record<string, Record<string, number>>) => buildNewCompanySegmentQuarterly("fujitsu", {
    rows, labels: { a: "A" }, note: "", sources: [], boundaryAfter: {}, history: { values: history },
  });
  const full = buildWith({ "fy2023-q2": { a: 10 }, "fy2023-q3": { a: 20 }, "fy2023-q4": { a: 30 } });
  const a = full.movingAverageSeries[0];
  expect(at(a.points, "fy2024-q1")).toBe(25);
  expect(at(a.points, "fy2024-q2")).toBe(35);
  expect(at(a.points, "fy2024-q3")).toBe(45);
  // 単独表示は増えない
  expect(full.series[0].points).toHaveLength(10);
  expect(full.series[0].points[0].value).toBe(40);
  // 過去Q2だけ欠ければ先頭だけ欠測、Q2以降は残る
  const missing = buildWith({ "fy2023-q3": { a: 20 }, "fy2023-q4": { a: 30 } });
  expect(at(missing.movingAverageSeries[0].points, "fy2024-q1")).toBeNull();
  expect(at(missing.movingAverageSeries[0].points, "fy2024-q2")).toBe(35);
  // 0・負値は有効、非有限値は欠測
  const signed = buildWith({ "fy2023-q2": { a: 0 }, "fy2023-q3": { a: -20 }, "fy2023-q4": { a: 30 } });
  expect(at(signed.movingAverageSeries[0].points, "fy2024-q1")).toBe((0 - 20 + 30 + 40) / 4);
  const nonFinite = buildWith({ "fy2023-q2": { a: Number.NaN }, "fy2023-q3": { a: 20 }, "fy2023-q4": { a: 30 } });
  expect(at(nonFinite.movingAverageSeries[0].points, "fy2024-q1")).toBeNull();
});

it("境界前の新基準代替値で境界後の窓だけを新基準で計算する", () => {
  const rows = Array.from({ length: 10 }, (_, index) => ({ a: (index + 1) * 10 }));
  const result = buildNewCompanySegmentQuarterly("nec", {
    rows, labels: { a: "A" }, note: "", sources: [],
    boundaryAfter: { a: "fy2025-q4" },
    alternative: {
      values: { "fy2025-q2": { a: 100 }, "fy2025-q3": { a: 200 }, "fy2025-q4": { a: 300 } },
      substituteSide: "before", beforeLabel: "旧", afterLabel: "新", note: "基準注記",
    },
  });
  const a = result.movingAverageSeries[0];
  // 境界以前の窓は既存行のまま
  expect(at(a.points, "fy2025-q4")).toBe((50 + 60 + 70 + 80) / 4);
  // 境界をまたぐ窓は代替値＋境界後の既存行（新旧を期別に混ぜない）
  expect(at(a.points, "fy2026-q1")).toBe((100 + 200 + 300 + 90) / 4);
  expect(at(a.points, "fy2026-q2")).toBe((200 + 300 + 90 + 100) / 4);
  expect(a.points.find((point) => point.periodId === "fy2025-q4")?.scopeLabel).toBe("旧");
  expect(a.points.find((point) => point.periodId === "fy2026-q1")?.scopeLabel).toBe("新");
  expect(a.scopeNote).toBe("基準注記");
});
