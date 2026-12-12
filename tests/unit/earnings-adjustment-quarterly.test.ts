import { describe, expect, it } from "vitest";
import type { QuarterlyEarningsAdjustmentRecord } from "@/lib/data/quarterly";
import { buildEarningsAdjustmentQuarterlyData } from "@/lib/data/companies/earnings-adjustment-quarterly";
import {
  nttEarningsAdjustmentQuarterlyData,
  rakutenEarningsAdjustmentQuarterlyData,
} from "@/lib/data/companies/earnings-adjustment-data";

type PeriodId =
  | "fy2024-q1"
  | "fy2024-q2"
  | "fy2024-q3"
  | "fy2024-q4"
  | "fy2025-q1";

const periods: readonly PeriodId[] = [
  "fy2024-q1",
  "fy2024-q2",
  "fy2024-q3",
  "fy2024-q4",
  "fy2025-q1",
];

function record(
  periodId: PeriodId,
  cumulativeFinanceNet: number,
  cumulativeIncomeTax: number,
): QuarterlyEarningsAdjustmentRecord<PeriodId> {
  return {
    periodId,
    cumulativeFinanceNet,
    cumulativeIncomeTax,
    source: {
      label: `FY ${periodId}`,
      url: `https://example.com/${periodId}.pdf`,
      retrievedAt: "2026-12-12",
      docType: "決算短信",
    },
  };
}

describe("金融収益費用・法人税等の四半期系列", () => {
  it("2023年Q2〜2024年Q1の単独値を使って2024年Q1から4期MAを表示する", () => {
    for (const data of [nttEarningsAdjustmentQuarterlyData, rakutenEarningsAdjustmentQuarterlyData]) {
      const finance = data.movingAverageSeries.find(({ label }) => label === "金融収益・費用")!;
      const tax = data.movingAverageSeries.find(({ label }) => label === "法人税等")!;

      expect(finance.points[0]).toMatchObject({
        periodId: "fy2024-q1",
        value: data === nttEarningsAdjustmentQuarterlyData ? -19_552 : 4_507.25,
      });
      expect(tax.points[0]).toMatchObject({
        periodId: "fy2024-q1",
        value: data === nttEarningsAdjustmentQuarterlyData ? -147_144.5 : -28_987.25,
      });
    }
  });

  it("累計差分から単独値を導き、連続する4期だけで移動平均を計算する", () => {
    const data = buildEarningsAdjustmentQuarterlyData({
      records: [
        record("fy2024-q1", 10, -3),
        record("fy2024-q2", 30, -8),
        record("fy2024-q3", 25, -10),
        record("fy2024-q4", 50, -10),
        record("fy2025-q1", 70, -7),
      ],
      displayPeriodIds: periods,
      labelFor: (periodId) => `${periodId} label`,
      latestNote: "最新期",
    });
    const finance = data.quarterlySeries.find(({ label }) => label === "金融収益・費用")!;
    const tax = data.quarterlySeries.find(({ label }) => label === "法人税等")!;
    const financeAverage = data.movingAverageSeries.find(({ key }) => key === finance.key)!;
    const taxAverage = data.movingAverageSeries.find(({ key }) => key === tax.key)!;

    // FY2025 Q1 starts a fresh cumulative period, so its cumulative value is its quarter value.
    expect(finance.points.map(({ value }) => value)).toEqual([10, 20, -5, 25, 70]);
    expect(tax.points.map(({ value }) => value)).toEqual([-3, -5, -2, 0, -7]);
    expect(financeAverage.points.map(({ value }) => value)).toEqual([
      null,
      null,
      null,
      12.5,
      27.5,
    ]);
    expect(taxAverage.points.map(({ value }) => value)).toEqual([
      null,
      null,
      null,
      -2.5,
      -3.5,
    ]);
  });
});
