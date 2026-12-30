import { expect, it } from "vitest";
import { fujitsuEbitda, hitachiEbitda, necEbitda } from "@/lib/data/companies/new-company-ebitda";
import { comparison } from "@/lib/data/ma-comparison";

it("日立の公表EBITDAを十億円から百万円へ換算し4期MAを算出する", () => {
  const series = hitachiEbitda.series[0]!;
  expect(series.points.find((p) => p.periodId === "fy2026-q2")?.value).toBe(452_300);
  expect(hitachiEbitda.movingAverageSeries[0]!.points.find((p) => p.periodId === "fy2024-q1")?.value).toBe((343900 + 430900 + 292200 + 363300) / 4);
});

it("富士通の参考EBITDAは継続事業の営業利益と開示された償却費から算出する", () => {
  const points = fujitsuEbitda.series[0]!.points;
  expect(points.find((p) => p.periodId === "fy2026-q2")?.value).toBe((107602 - 52534) + (662 - 324) * 100);
  expect(fujitsuEbitda.movingAverageSeries[0]!.points.find((p) => p.periodId === "fy2024-q1")?.value).toBeNull();
});

it("富士通の比較系列は基準期が欠測でも後続の実数を保持する", () => {
  const row = comparison().find((entry) => entry.slug === "fujitsu" && entry.key === "ebitda");
  expect(row?.base).toBeNull();
  expect(row?.points[0]).toBeNull();
  expect(row?.points.some((point) => point?.value != null)).toBe(true);
});

it("NECのEBITDAは会社定義に沿ってその他の損益を含めず算出する", () => {
  const point = necEbitda.series[0]!.points.find((p) => p.periodId === "fy2026-q2");
  expect(point?.value).toBe((588_741 - 424_224 + 76_052) - (268_363 - 208_359 + 39_345));
});
