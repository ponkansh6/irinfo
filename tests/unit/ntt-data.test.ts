import { describe, expect, it } from "vitest";
import { getComparisonMetrics } from "@/lib/data/schema";
import {
  companySchema,
  earningsSummarySchema,
  presentationSchema,
  sourceRefSchema,
} from "@/lib/data/schema";
import {
  nttCompany,
  nttEarningsSummary,
  nttKessanSource,
  nttPresentation,
  nttPresentationSource,
} from "@/lib/data/companies/ntt";

describe("NTT データ", () => {
  it("企業情報がスキーマに適合する", () => {
    expect(companySchema.parse(nttCompany)).toEqual(nttCompany);
    expect(nttCompany).toMatchObject({
      name: "NTT株式会社",
      ticker: "9432",
      updatedAt: "2026-11-26",
    });
  });

  it("出典がスキーマに適合する", () => {
    expect(sourceRefSchema.parse(nttKessanSource)).toEqual(nttKessanSource);
    expect(sourceRefSchema.parse(nttPresentationSource)).toEqual(
      nttPresentationSource,
    );
  });

  it("決算概要と指標がスキーマに適合する", () => {
    expect(earningsSummarySchema.parse(nttEarningsSummary)).toEqual(
      nttEarningsSummary,
    );
    expect(nttEarningsSummary.period).toMatchObject({
      fiscalYear: 2026,
      quarter: 2,
      isCumulative: true,
    });
  });

  it("中間期の指標値が短信と一致する", () => {
    const metrics = new Map(
      nttEarningsSummary.metrics.map((metric) => [metric.key, metric]),
    );

    expect(metrics.get("operatingRevenue")).toMatchObject({
      label: "営業収益",
      value: 7_362_154,
      previousValue: 6_772_713,
      unit: "百万円",
      yoyPercent: 8.7,
    });
    expect(metrics.get("operatingIncome")).toMatchObject({
      label: "営業利益",
      value: 830_073,
      previousValue: 945_029,
      unit: "百万円",
      yoyPercent: -12.2,
    });
    expect(metrics.get("pretaxIncome")).toMatchObject({
      label: "税引前中間利益",
      value: 766_381,
      unit: "百万円",
      yoyPercent: -13.8,
    });
    expect(metrics.get("netIncomeAttributableToOwners")).toMatchObject({
      label: "当社に帰属する中間利益",
      value: 500_193,
      previousValue: 595_651,
      unit: "百万円",
      yoyPercent: -16,
    });
    expect(metrics.get("basicEarningsPerShare")).toMatchObject({
      label: "基本的1株当たり中間利益",
      value: 6.15,
      unit: "円",
    });
    expect(metrics.get("totalAssets")).toMatchObject({
      label: "総資産",
      value: 48_733_315,
      unit: "百万円",
    });
    expect(metrics.get("shareholdersEquity")).toMatchObject({
      label: "株主資本",
      value: 9_905_911,
      unit: "百万円",
    });
    expect(metrics.get("equityRatio")).toMatchObject({
      label: "株主資本比率",
      value: 20.3,
      unit: "%",
    });
  });

  it("グラフ対象の3指標は決算短信の出典と取得日で統一されている", () => {
    for (const metric of getComparisonMetrics(nttEarningsSummary)) {
      expect(metric.sourceUrl).toBe(nttKessanSource.url);
      expect(metric.retrievedAt).toBe("2026-11-26");
    }
  });

  it("getComparisonMetrics は3指標を固定順で返す", () => {
    expect(
      getComparisonMetrics(nttEarningsSummary).map(({ key, previousValue, yoyPercent }) => ({
        key,
        previousValue,
        yoyPercent,
      })),
    ).toEqual([
      { key: "operatingRevenue", previousValue: 6_772_713, yoyPercent: 8.7 },
      { key: "operatingIncome", previousValue: 945_029, yoyPercent: -12.2 },
      {
        key: "netIncomeAttributableToOwners",
        previousValue: 595_651,
        yoyPercent: -16,
      },
    ]);
  });

  it("対象キーの前年同期値が欠けたら getComparisonMetrics は失敗する", () => {
    const incomplete = {
      ...nttEarningsSummary,
      metrics: nttEarningsSummary.metrics.map((metric) =>
        metric.key === "operatingIncome"
          ? { ...metric, previousValue: null }
          : metric,
      ),
    } as typeof nttEarningsSummary;

    expect(() => getComparisonMetrics(incomplete)).toThrow();
  });

  it("決算説明資料がスキーマに適合し、要点を保持する", () => {
    expect(presentationSchema.parse(nttPresentation)).toEqual(nttPresentation);
    expect(nttPresentation.summaryPoints.map((point) => point.text)).toEqual([
      "対前年増収・減益",
      "営業収益は過去最高を更新",
    ]);
  });
});
