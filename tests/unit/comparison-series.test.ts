import { describe, expect, it } from "vitest";
import type { ComparisonPoint } from "@/lib/data/schema";
import { getComparisonSeries } from "@/lib/data/schema";
import {
  nttEarningsSummary,
  nttFy2024InterimData,
  nttKessanSource,
} from "@/lib/data/companies/ntt";

const series = getComparisonSeries(nttEarningsSummary, nttFy2024InterimData);

describe("2024年度中間期の転記データ", () => {
  it("2025年度第2四半期決算短信の前年同期欄の3値と出典を保持する", () => {
    expect(nttFy2024InterimData.values).toEqual({
      operatingRevenue: 6_590_625,
      operatingIncome: 920_255,
      netIncomeAttributableToOwners: 554_792,
    });
    expect(nttFy2024InterimData.source).toMatchObject({
      label: "2025年度 第2四半期（中間期）決算短信〔IFRS〕（連結）",
      url: "https://group.ntt/jp/ir/library/results/2025/pdf/fy2025q2kessan1104.pdf",
      retrievedAt: "2026-11-26",
      docType: "決算短信",
    });
    expect(nttFy2024InterimData.note).toBe("前年同期欄から転記");
  });
});

describe("getComparisonSeries", () => {
  it("3指標を2024→2025→2026の順に固定する", () => {
    expect(series.map(({ key }) => key)).toEqual([
      "operatingRevenue",
      "operatingIncome",
      "netIncomeAttributableToOwners",
    ]);
    expect(series[0].points).toEqual([
      { year: 2024, label: "2024年度中間期", value: 6_590_625 },
      { year: 2025, label: "2025年度中間期", value: 6_772_713 },
      { year: 2026, label: "2026年度中間期", value: 7_362_154 },
    ]);
  });

  it("2025・2026の既存値を3指標すべてで不変に保つ", () => {
    expect(series.map(({ points }) => points.slice(1).map(({ value }) => value))).toEqual([
      [6_772_713, 7_362_154],
      [945_029, 830_073],
      [595_651, 500_193],
    ]);
  });

  it("2024の出典メタデータと単位を描画データに保持する", () => {
    for (const item of series) {
      expect(item.unit).toBe("百万円");
      expect(item.historySource).toEqual(nttFy2024InterimData.source);
      expect(item.historyNote).toBe("前年同期欄から転記");
      expect(item.source).toEqual(nttKessanSource);
    }
  });

  it("年度欠損・NaN・単位欠落・出典不正では途中結果を返さず失敗する", () => {
    expect(() =>
      getComparisonSeries(nttEarningsSummary, {
        ...nttFy2024InterimData,
        values: {
          ...nttFy2024InterimData.values,
          operatingIncome: Number.NaN,
        },
      }),
    ).toThrow();
    expect(() =>
      getComparisonSeries(nttEarningsSummary, {
        ...nttFy2024InterimData,
        note: "",
      }),
    ).toThrow();
    expect(() =>
      getComparisonSeries(
        {
          ...nttEarningsSummary,
          metrics: nttEarningsSummary.metrics.map((metric) =>
            metric.key === "operatingRevenue"
              ? { ...metric, unit: "%" as const }
              : metric,
          ),
        },
        nttFy2024InterimData,
      ),
    ).toThrow();
  });

  it("型: 年度は2024・2025・2026に制限される", () => {
    const valid: ComparisonPoint = {
      year: 2024,
      label: "2024年度中間期",
      value: 1,
    };
    const invalid: ComparisonPoint = {
      // @ts-expect-error 2027 は許可されない
      year: 2027,
      label: "2027年度中間期",
      value: 1,
    };
    expect(valid.year).toBe(2024);
    expect(invalid.year).toBe(2027);
  });
});
