import { describe, expect, it } from "vitest";
import * as nec from "@/lib/data/companies/nec-quarterly";
import { cumulativeRecordSchema } from "@/lib/data/quarterly";
import { companyPageEntries } from "@/lib/data/companies/company-registry";

const { necCumulativeRecords } = nec;

it("NECの売上原価と販管費は累計額の差から算出する", () => {
  const series = companyPageEntries.find((entry) => entry.slug === "nec")!.earnings.expenseQuarterlySeries!;
  expect(series.find((item) => item.key.endsWith("sga"))?.points.find((point) => point.periodId === "fy2026-q2")?.value).toBe(-(424224 - 208359));
  expect(series.find((item) => item.key.endsWith("costOfSales"))?.points.find((point) => point.periodId === "fy2026-q2")?.value).toBe(-((1753857 - 588741) - (819774 - 268363)));
});

describe("NECの四半期原資料", () => {
  it("2026年度中間期と第1四半期の累計値から単独値を再現できる", () => {
    const revenue = necCumulativeRecords.filter((r) => r.metricKey === "operatingRevenue");
    const q1 = revenue.find((r) => r.periodId === "fy2026-q1");
    const q2 = revenue.find((r) => r.periodId === "fy2026-q2");
    expect(q1?.cumulativeValue).toBe(819_774);
    expect(q2?.cumulativeValue).toBe(1_753_857);
    expect(q2!.cumulativeValue - q1!.cumulativeValue).toBe(934_083);
  });

  it("2023年度から14四半期の3指標に各期の公式資料を持つ", () => {
    expect(necCumulativeRecords).toHaveLength(42);
    expect(necCumulativeRecords.every((record) => cumulativeRecordSchema.safeParse(record).success)).toBe(true);
    expect(new Set(necCumulativeRecords.map((record) => `${record.periodId}:${record.metricKey}`)).size).toBe(42);
  });

  it("表示用の単独値と4期移動平均を前年の履歴から計算する", () => {
    const series = nec.necQuarterlySeries.find((item) => item.key === "operatingRevenue")!;
    const average = nec.necQuarterlyMovingAverageSeries.find((item) => item.key === "operatingRevenue")!;
    expect(series.points.find((point) => point.periodId === "fy2026-q2")?.value).toBe(934_083);
    // 2023年度Q2〜Q4と2024年度Q1の合計＝2023年度通期−2023年度Q1＋2024年度Q1。
    expect(average.points.find((point) => point.periodId === "fy2024-q1")?.value).toBe((3_477_262 - 706_542 + 690_296) / 4);
  });

  it("営業CFから有形・無形資産の取得支出を引いて四半期単独FCFを計算する", () => {
    const point = nec.necFcfSeries.points.find((item) => item.periodId === "fy2026-q2")!;
    // 中間累計18,600−(43,652+10,927)からQ1累計160,178−(13,459+4,728)を差し引く。
    expect(point.value).toBe((18_600 - 43_652 - 10_927) - (160_178 - 13_459 - 4_728));
    expect(point.capitalExpenditures).toBe((43_652 + 10_927) - (13_459 + 4_728));
  });
});
