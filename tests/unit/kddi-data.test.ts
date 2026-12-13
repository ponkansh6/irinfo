import { describe, expect, it } from "vitest";
import {
  companySchema,
  earningsSummarySchema,
  presentationSchema,
} from "@/lib/data/schema";
import {
  kddiCompany,
  kddiEarningsSummary,
  kddiKessanSource,
  kddiPeriod,
  kddiPresentation,
  kddiPresentationSource,
} from "@/lib/data/companies/kddi";
import {
  getKddiFreeCashFlowMovingAverageSeries,
  getKddiFreeCashFlowSeries,
  kddiCumulativeRecords,
  kddiQuarterlyMovingAverageSeries,
  kddiQuarterlyMovingAverageSources,
  kddiQuarterlySeries,
} from "@/lib/data/companies/kddi-quarterly";
import {
  kddiSegmentComposition,
  kddiSegmentCompositionView,
} from "@/lib/data/companies/kddi-segments";
import { kddiPresentationComparison } from "@/lib/data/companies/kddi-presentation-comparison";
import { kddiPresentationComparisonSchema } from "@/lib/data/presentation-comparison";

const KESSAN_URL =
  "https://www.kddi.com/content/dam/kddi-com/extlib/files/corporate/ir/library/presentation/2027/pdf/kddi_2027_2qc_QMvjv1.pdf";
const PRESENTATION_URL =
  "https://www.kddi.com/content/dam/kddi-com/extlib/files/corporate/ir/library/presentation/2027/pdf/kddi_261106_main_X5IBau.pdf";

describe("kddiCompany / kddiPeriod", () => {
  it("会社情報がスキーマを通り、証券コードと取得日が公式情報と一致する", () => {
    expect(() => companySchema.parse(kddiCompany)).not.toThrow();
    expect(kddiCompany.slug).toBe("kddi");
    expect(kddiCompany.name).toBe("KDDI株式会社");
    expect(kddiCompany.ticker).toBe("9433");
    expect(kddiCompany.officialIrUrl).toBe(
      "https://www.kddi.com/corporate/ir/",
    );
    expect(kddiCompany.updatedAt).toBe("2026-12-13");
  });

  it("期間ラベルは公式表記の3月期で、年度表記を含まない", () => {
    expect(kddiPeriod.id).toBe("fy2026-q2");
    expect(kddiPeriod.fiscalYear).toBe(2026);
    expect(kddiPeriod.quarter).toBe(2);
    expect(kddiPeriod.label).toBe("2027年3月期 第2四半期（中間期）");
    expect(kddiPeriod.label).not.toContain("年度");
    expect(kddiPeriod.isCumulative).toBe(true);
  });
});

describe("kddiEarningsSummary", () => {
  it("スキーマを通り、出典は2027年3月期第2四半期短信のみ", () => {
    expect(() => earningsSummarySchema.parse(kddiEarningsSummary)).not.toThrow();
    expect(kddiEarningsSummary.period).toBe(kddiPeriod);
    expect(kddiEarningsSummary.sources).toEqual([kddiKessanSource]);
    expect(kddiKessanSource).toEqual({
      label: "2027年3月期 第2四半期（中間期）決算短信〔IFRS〕（連結）",
      url: KESSAN_URL,
      retrievedAt: "2026-12-13",
      docType: "決算短信",
    });
  });

  it("主要指標が短信の累計値・前年同期値・増減率と一致する", () => {
    const byKey = new Map(kddiEarningsSummary.metrics.map((m) => [m.key, m]));
    expect(byKey.get("operatingRevenue")).toMatchObject({
      label: "売上高",
      value: 3_052_811,
      previousValue: 2_916_005,
      unit: "百万円",
      yoyPercent: 4.7,
    });
    expect(byKey.get("operatingIncome")).toMatchObject({
      label: "営業利益",
      value: 559_291,
      previousValue: 555_004,
      yoyPercent: 0.8,
    });
    expect(byKey.get("adjustedOperatingIncome")).toMatchObject({
      label: "調整後営業利益",
      value: 633_082,
      previousValue: 555_702,
      yoyPercent: 13.9,
    });
    expect(byKey.get("pretaxIncome")).toMatchObject({
      label: "税引前中間利益",
      value: 593_307,
      previousValue: 563_397,
      yoyPercent: 5.3,
    });
    expect(byKey.get("netIncomeAttributableToOwners")).toMatchObject({
      label: "親会社の所有者に帰属する中間利益",
      value: 363_274,
      previousValue: 359_882,
      yoyPercent: 0.9,
    });
    expect(byKey.get("basicEarningsPerShare")?.value).toBe(96.83);
    expect(byKey.get("totalAssets")?.value).toBe(18_846_331);
    expect(byKey.get("shareholdersEquity")).toMatchObject({
      label: "親会社の所有者に帰属する持分",
      value: 5_001_786,
    });
    expect(byKey.get("equityRatio")).toMatchObject({
      label: "親会社所有者帰属持分比率",
      value: 26.5,
      unit: "%",
    });
  });

  it("利益内訳は短信の損益計算書科目で、帰属区間は差額と一致する", () => {
    const breakdown = kddiEarningsSummary.profitBreakdown;
    expect(breakdown?.unit).toBe("百万円");
    expect(breakdown?.sourceUrl).toBe(KESSAN_URL);
    expect(breakdown?.operating).toEqual([
      { label: "売上原価", value: -1_720_817 },
      { label: "販売費及び一般管理費", value: -800_074 },
      { label: "その他の収益・費用純額", value: 4_354 },
      { label: "持分法による投資損益", value: 23_016 },
    ]);
    // 短信の百万円未満四捨五入により営業区間の合計は差額と1百万円差がある
    const operatingSum = breakdown!.operating.reduce((s, i) => s + i.value, 0);
    expect(operatingSum).toBe(559_291 - 3_052_811 - 1);
    expect(breakdown?.attributable).toEqual([
      { label: "金融収益・費用純額", value: -15_582 },
      { label: "その他の営業外損益", value: 49_598 },
      { label: "法人所得税費用", value: -186_371 },
      { label: "非支配持分への利益配分", value: -43_662 },
    ]);
    const attributableSum = breakdown!.attributable.reduce(
      (s, i) => s + i.value,
      0,
    );
    expect(attributableSum).toBe(363_274 - 559_291);
  });
});

describe("kddiPresentation", () => {
  it("スキーマを通り、説明資料の公開日と出典が一致する", () => {
    expect(() => presentationSchema.parse(kddiPresentation)).not.toThrow();
    expect(kddiPresentation.period).toBe(kddiPeriod);
    expect(kddiPresentation.publishedAt).toBe("2026-11-06");
    expect(kddiPresentation.documentUrl).toBe(PRESENTATION_URL);
    expect(kddiPresentation.sources).toEqual([kddiPresentationSource]);
    expect(kddiPresentation.summaryPoints.length).toBeGreaterThan(0);
    for (const point of kddiPresentation.summaryPoints) {
      expect(point.sourceUrl).toBe(PRESENTATION_URL);
      expect(point.retrievedAt).toBe("2026-12-13");
    }
  });
});

function cumulativeValue(periodId: string, metricKey: string): number {
  const record = kddiCumulativeRecords.find(
    (r) => r.periodId === periodId && r.metricKey === metricKey,
  );
  if (!record) throw new Error(`missing ${periodId} ${metricKey}`);
  return record.cumulativeValue;
}

describe("kddiCumulativeRecords", () => {
  it("2023年度Q1〜2026年度Q2の14期×3指標を保持する", () => {
    expect(kddiCumulativeRecords).toHaveLength(42);
    for (const record of kddiCumulativeRecords) {
      expect(record.unit).toBe("百万円");
      expect(record.source.url).toContain("kddi.com");
      expect(record.source.retrievedAt).toBe("2026-12-13");
    }
  });

  it("訂正対象期は訂正版・訂正後の比較情報の値を採用する", () => {
    // 2024年3月期（fy2023）は訂正後の比較情報。原版の売上高Q1 1,332,576等ではない
    expect(cumulativeValue("fy2023-q1", "operatingRevenue")).toBe(1_316_109);
    expect(cumulativeValue("fy2023-q1", "operatingIncome")).toBe(264_946);
    expect(cumulativeValue("fy2023-q1", "netIncomeAttributableToOwners")).toBe(175_185);
    expect(cumulativeValue("fy2023-q2", "operatingRevenue")).toBe(2_741_275);
    expect(cumulativeValue("fy2023-q2", "operatingIncome")).toBe(557_205);
    expect(cumulativeValue("fy2023-q2", "netIncomeAttributableToOwners")).toBe(365_498);
    expect(cumulativeValue("fy2023-q3", "operatingRevenue")).toBe(4_219_979);
    expect(cumulativeValue("fy2023-q4", "operatingRevenue")).toBe(5_699_724);
    expect(cumulativeValue("fy2023-q4", "operatingIncome")).toBe(912_031);
    expect(cumulativeValue("fy2023-q4", "netIncomeAttributableToOwners")).toBe(600_281);
    // 2025年3月期（fy2024）Q2は訂正後の比較情報。原版の売上高2,855,713ではない
    expect(cumulativeValue("fy2024-q2", "operatingRevenue")).toBe(2_821_320);
    expect(cumulativeValue("fy2024-q2", "operatingIncome")).toBe(562_193);
    expect(cumulativeValue("fy2024-q2", "netIncomeAttributableToOwners")).toBe(339_894);
  });

  it("訂正版を出典とする期はラベルに訂正を含む", () => {
    const correctedPeriods = [
      "fy2023-q1",
      "fy2023-q2",
      "fy2023-q3",
      "fy2023-q4",
      "fy2024-q1",
      "fy2024-q2",
      "fy2024-q3",
      "fy2024-q4",
      "fy2025-q1",
      "fy2025-q2",
    ];
    for (const periodId of correctedPeriods) {
      const record = kddiCumulativeRecords.find((r) => r.periodId === periodId)!;
      expect(record.source.label).toContain("訂正");
    }
  });

  it("最新期の累計値は計画書の検算表と一致する", () => {
    expect(cumulativeValue("fy2026-q1", "operatingRevenue")).toBe(1_487_316);
    expect(cumulativeValue("fy2026-q2", "operatingRevenue")).toBe(3_052_811);
    expect(cumulativeValue("fy2026-q1", "operatingIncome")).toBe(314_248);
    expect(cumulativeValue("fy2026-q2", "operatingIncome")).toBe(559_291);
    expect(cumulativeValue("fy2026-q1", "netIncomeAttributableToOwners")).toBe(195_465);
    expect(cumulativeValue("fy2026-q2", "netIncomeAttributableToOwners")).toBe(363_274);
  });
});

describe("kddiQuarterlySeries", () => {
  it("3指標×10期を3月期ラベルで表示する", () => {
    expect(kddiQuarterlySeries.map((s) => s.label)).toEqual([
      "売上高",
      "営業利益",
      "親会社の所有者に帰属する四半期利益",
    ]);
    for (const series of kddiQuarterlySeries) {
      expect(series.points).toHaveLength(10);
      expect(series.points[0]!.label).toBe("2025年3月期Q1");
      expect(series.points[9]!.label).toBe("2027年3月期Q2");
      expect(series.chart.rangeLabel).toBe("2025年3月期Q1〜2027年3月期Q2");
      expect(series.latestNote).toBe("2027年3月期はQ2まで公表済み");
    }
  });

  it("Q2単独値は中間累計からQ1累計を引いた値になる", () => {
    const revenue = kddiQuarterlySeries[0]!.points[9]!;
    const operating = kddiQuarterlySeries[1]!.points[9]!;
    const attributable = kddiQuarterlySeries[2]!.points[9]!;
    expect(revenue.value).toBe(1_565_495);
    expect(operating.value).toBe(245_043);
    expect(attributable.value).toBe(167_809);
    expect(revenue.derivedFrom).toEqual(["fy2026-q2", "fy2026-q1"]);
  });

  it("Q1単独値は累計値そのもので、年度をまたぐ差分を取らない", () => {
    const fy2025q1 = kddiQuarterlySeries[0]!.points[4]!;
    expect(fy2025q1.periodId).toBe("fy2025-q1");
    expect(fy2025q1.value).toBe(1_415_734);
    expect(fy2025q1.derivedFrom).toEqual(["fy2025-q1"]);
  });
});

describe("kddi 移動平均", () => {
  it("2024年度Q1の売上高4期MAは2023年度Q2〜Q4履歴を含む", () => {
    const revenueMa = kddiQuarterlyMovingAverageSeries[0]!;
    expect(revenueMa.points).toHaveLength(10);
    // (1,425,166 + 1,478,704 + 1,479,745 + 1,373,856) / 4
    expect(revenueMa.points[0]!.value).toBe(1_439_367.75);
    for (const series of kddiQuarterlyMovingAverageSeries) {
      for (const point of series.points) {
        expect(point.value).not.toBeNull();
      }
    }
  });

  it("移動平均の出典は履歴期の資料を含む", () => {
    expect(kddiQuarterlyMovingAverageSources.length).toBeGreaterThan(0);
    for (const source of kddiQuarterlyMovingAverageSources) {
      expect(source.url).toContain("kddi.com");
    }
  });
});

describe("getKddiFreeCashFlowSeries", () => {
  it("FCFは営業CFから有形・無形資産の取得支出を引いた値になる", () => {
    const fcf = getKddiFreeCashFlowSeries();
    expect(fcf.points).toHaveLength(10);
    expect(fcf.note).toContain("有形固定資産・無形資産の取得");
    const latest = fcf.points[9]!;
    // 営業CF単独 428,203-(-113,535)、設備投資単独 (145,708+117,300)-(82,997+72,913)
    expect(latest.operatingCashFlow).toBe(541_738);
    expect(latest.capitalExpenditures).toBe(107_098);
    expect(latest.value).toBe(434_640);
    const first = fcf.points[0]!;
    expect(first.periodId).toBe("fy2024-q1");
    expect(first.operatingCashFlow).toBe(773_020);
    expect(first.capitalExpenditures).toBe(98_655 + 53_531);
    expect(first.value).toBe(773_020 - 152_186);
  });

  it("FCF移動平均は履歴期を含めて全期間で算出できる", () => {
    const ma = getKddiFreeCashFlowMovingAverageSeries();
    expect(ma).toHaveLength(10);
    for (const point of ma) {
      expect(point.freeCashFlow).not.toBeNull();
      expect(point.freeCashFlow!).toBeCloseTo(
        point.operatingCashFlow! - point.capitalExpenditures!,
        10,
      );
    }
  });
});

describe("kddiSegmentComposition", () => {
  it("新3区分+その他で前年同期・今期の中間累計を保持する", () => {
    expect(kddiSegmentComposition.periods.map((p) => p.periodId)).toEqual([
      "fy2025-q2",
      "fy2026-q2",
    ]);
    for (const period of kddiSegmentComposition.periods) {
      expect(period.segments.map((s) => s.key)).toEqual([
        "telecomCore",
        "personalGrowth",
        "businessGrowth",
        "other",
      ]);
      expect(period.segments.map((s) => s.label)).toEqual([
        "テレコムコア",
        "パーソナルグロース",
        "ビジネスグロース",
        "その他",
      ]);
      expect(period.source.url).toBe(KESSAN_URL);
    }
  });

  it("外部顧客売上高の合計が連結売上高と一致する", () => {
    const [prior, current] = kddiSegmentComposition.periods;
    expect(prior!.segments.map((s) => s.revenue)).toEqual([
      2_090_880, 523_579, 242_917, 58_628,
    ]);
    expect(current!.segments.map((s) => s.revenue)).toEqual([
      2_165_374, 562_888, 267_797, 56_754,
    ]);
    expect(prior!.totals.revenue).toBe(2_916_005);
    expect(current!.totals.revenue).toBe(3_052_811);
  });

  it("セグメント利益は調整額を経て調整後営業利益、調整項目を経て営業利益に照合する", () => {
    const [prior, current] = kddiSegmentComposition.periods;
    expect(prior!.segments.map((s) => s.operatingIncome)).toEqual([
      373_299, 110_840, 33_656, 38_988,
    ]);
    expect(current!.segments.map((s) => s.operatingIncome)).toEqual([
      435_673, 114_935, 39_967, 43_380,
    ]);
    expect(prior!.totals).toEqual({
      revenue: 2_916_005,
      segmentProfit: 556_783,
      elimination: -1_081,
      adjustedOperatingIncome: 555_702,
      adjustmentItems: -698,
      operatingIncome: 555_004,
    });
    expect(current!.totals).toEqual({
      revenue: 3_052_811,
      segmentProfit: 633_954,
      elimination: -873,
      adjustedOperatingIncome: 633_082,
      adjustmentItems: -73_791,
      operatingIncome: 559_291,
    });
  });

  it("viewは売上高・セグメント利益ラベルと注記を持つ", () => {
    expect(kddiSegmentCompositionView.display?.labels?.revenue).toBe("売上高");
    expect(kddiSegmentCompositionView.display?.labels?.profit).toBe(
      "セグメント利益",
    );
    expect(kddiSegmentCompositionView.note).toContain("調整後営業利益");
    expect(kddiSegmentCompositionView.periods[1]!.bands[0].label).toBe("売上高");
    expect(kddiSegmentCompositionView.periods[1]!.bands[1].label).toBe(
      "セグメント利益",
    );
  });
});

describe("kddiPresentationComparison", () => {
  it("2観点がスキーマを通り、出典はKDDI公式資料のみ", () => {
    expect(() =>
      kddiPresentationComparisonSchema.parse(kddiPresentationComparison),
    ).not.toThrow();
    expect(kddiPresentationComparison.map((v) => v.id)).toEqual([
      "stanceOnResults",
      "topics",
    ]);
    for (const viewpoint of kddiPresentationComparison) {
      expect(viewpoint.current.termLabel).toBe("当期");
      expect(viewpoint.current.periodLabel).toContain("2027年3月期");
      expect(viewpoint.current.source.url).toContain("kddi.com");
      expect(viewpoint.current.source.retrievedAt).toBe("2026-12-13");
      expect(viewpoint.current.blocks.length).toBeGreaterThanOrEqual(2);
    }
  });
});
