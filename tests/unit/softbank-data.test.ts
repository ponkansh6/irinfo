import { describe, expect, it } from "vitest";
import {
  softbankCompany,
  softbankEarningsSummary,
  softbankPeriod,
  softbankPresentation,
} from "@/lib/data/companies/softbank";
import {
  softbankCumulativeRecords,
  softbankQuarterlySeries,
  softbankQuarterlyMovingAverageSeries,
  softbankQuarterlyMovingAverageSources,
  getSoftbankFreeCashFlowSeries,
  getSoftbankFreeCashFlowMovingAverageSeries,
} from "@/lib/data/companies/softbank-quarterly";
import {
  softbankSegmentComposition,
  softbankSegmentCompositionView,
} from "@/lib/data/companies/softbank-segments";
import { softbankPresentationComparison } from "@/lib/data/companies/softbank-presentation-comparison";

describe("softbank company / summary", () => {
  it("9434・3月期・IFRSの会社情報を持つ", () => {
    expect(softbankCompany.slug).toBe("softbank");
    expect(softbankCompany.name).toBe("ソフトバンク株式会社");
    expect(softbankCompany.ticker).toBe("9434");
    expect(softbankCompany.officialIrUrl).toContain("softbank.jp");
    expect(softbankPeriod.id).toBe("fy2026-q2");
    expect(softbankPeriod.label).toBe("2027年3月期 第2四半期（中間期）");
    expect(softbankPeriod.isCumulative).toBe(true);
    expect(softbankEarningsSummary.period).toBe(softbankPeriod);
  });

  it("決算概要は2027年3月期Q2中間累計の公式値", () => {
    const byKey = new Map(softbankEarningsSummary.metrics.map((m) => [m.key, m]));
    expect(byKey.get("operatingRevenue")?.value).toBe(3_798_747);
    expect(byKey.get("operatingRevenue")?.previousValue).toBe(3_400_835);
    expect(byKey.get("operatingRevenue")?.yoyPercent).toBe(11.7);
    expect(byKey.get("operatingIncome")?.value).toBe(642_134);
    expect(byKey.get("operatingIncome")?.previousValue).toBe(628_894);
    expect(byKey.get("pretaxIncome")?.value).toBe(650_654);
    expect(byKey.get("netIncomeAttributableToOwners")?.value).toBe(364_547);
    expect(byKey.get("netIncomeAttributableToOwners")?.previousValue).toBe(348_755);
    expect(byKey.get("basicEarningsPerShare")?.value).toBe(7.52);
    expect(byKey.get("totalAssets")?.value).toBe(20_047_515);
    expect(byKey.get("shareholdersEquity")?.value).toBe(3_118_049);
    expect(byKey.get("equityRatio")?.value).toBe(15.6);
    for (const metric of softbankEarningsSummary.metrics) {
      expect(metric.sourceUrl).toContain("softbank.jp");
      expect(metric.sourceUrl).not.toContain("group.softbank");
    }
  });

  it("利益要因の内訳が営業利益・帰属利益に照合する", () => {
    const breakdown = softbankEarningsSummary.profitBreakdown!;
    const operatingSum = breakdown.operating.reduce((s, i) => s + i.value, 0);
    expect(3_798_747 + operatingSum).toBe(642_134);
    const attributableSum = breakdown.attributable.reduce((s, i) => s + i.value, 0);
    expect(642_134 + attributableSum).toBe(364_547);
  });

  it("説明資料は2027年3月期Q2の公式資料", () => {
    expect(softbankPresentation.documentUrl).toContain("softbank.jp");
    expect(softbankPresentation.documentUrl).toContain("20261109");
    expect(softbankPresentation.period).toBe(softbankPeriod);
  });
});

describe("softbank quarterly", () => {
  it("累計レコードは14期×3指標で出典は全てsoftbank.jp", () => {
    expect(softbankCumulativeRecords).toHaveLength(42);
    for (const record of softbankCumulativeRecords) {
      expect(record.source.url).toContain("softbank.jp");
      expect(record.unit).toBe("百万円");
    }
  });

  it("表示系列は2025年3月期Q1〜2027年3月期Q2の10点、Q2単独=中間累計−Q1累計", () => {
    expect(softbankQuarterlySeries).toHaveLength(3);
    for (const series of softbankQuarterlySeries) {
      expect(series.points).toHaveLength(10);
    }
    const revenue = softbankQuarterlySeries.find((s) => s.key === "operatingRevenue")!;
    expect(revenue.points[0]!.periodId).toBe("fy2024-q1");
    expect(revenue.points[0]!.label).toContain("2025年3月期Q1");
    expect(revenue.points[0]!.value).toBe(1_535_722);
    const latest = revenue.points[9]!;
    expect(latest.periodId).toBe("fy2026-q2");
    expect(latest.label).toContain("2027年3月期Q2");
    expect(latest.value).toBe(3_798_747 - 1_814_722);
    const operatingIncome = softbankQuarterlySeries.find((s) => s.key === "operatingIncome")!;
    expect(operatingIncome.points[9]!.value).toBe(642_134 - 302_298);
    const attributable = softbankQuarterlySeries.find(
      (s) => s.key === "netIncomeAttributableToOwners",
    )!;
    expect(attributable.points[9]!.value).toBe(364_547 - 150_070);
    // 年度をまたぐ差分をしない: 2026年3月期Q1単独はQ1累計と同額
    expect(revenue.points[4]!.value).toBe(1_658_615);
  });

  it("4期移動平均は履歴を含めて先頭から表示できる", () => {
    const revenueMa = softbankQuarterlyMovingAverageSeries.find(
      (s) => s.key === "operatingRevenue",
    )!;
    expect(revenueMa.points).toHaveLength(10);
    expect(revenueMa.points[0]!.value).toBeCloseTo(1_547_514.5, 1);
    expect(softbankQuarterlyMovingAverageSources.length).toBeGreaterThanOrEqual(4);
    for (const source of softbankQuarterlyMovingAverageSources) {
      expect(source.url).toContain("softbank.jp");
    }
  });

  it("FCFは営業CF−有形・無形資産取得支出の単独四半期値", () => {
    const fcf = getSoftbankFreeCashFlowSeries();
    expect(fcf.points).toHaveLength(10);
    expect(fcf.points[8]!.value).toBe(100_422 - 164_356);
    expect(fcf.points[9]!.value).toBe(601_057 - 100_422 - (293_771 - 164_356));
    expect(fcf.note).toContain("営業活動によるCF");
    const ma = getSoftbankFreeCashFlowMovingAverageSeries();
    expect(ma).toHaveLength(10);
  });
});

describe("softbank segments", () => {
  it("公式5区分+その他、Q2中間累計の前年比較で連結に照合する", () => {
    const [prior, current] = softbankSegmentComposition.periods;
    expect(prior.periodId).toBe("fy2025-q2");
    expect(current.periodId).toBe("fy2026-q2");
    expect(current.segments.map((s) => s.label)).toEqual([
      "コンシューマ",
      "エンタープライズ",
      "ディストリビューション",
      "メディア・EC",
      "ファイナンス",
      "その他",
    ]);
    expect(current.totals.revenue).toBe(3_798_747);
    expect(current.totals.segmentProfit).toBe(640_227);
    expect(current.totals.elimination).toBe(1_907);
    expect(current.totals.operatingIncome).toBe(642_134);
    expect(prior.totals.revenue).toBe(3_400_835);
    expect(prior.totals.segmentProfit).toBe(629_452);
    expect(prior.totals.elimination).toBe(-558);
    expect(prior.totals.operatingIncome).toBe(628_894);
    const consumer = current.segments[0]!;
    expect(consumer.revenue).toBe(1_593_740);
    expect(consumer.operatingIncome).toBe(322_927);
    const other = current.segments[5]!;
    expect(other.operatingIncome).toBe(-26_420);
    expect(softbankSegmentCompositionView.periods).toHaveLength(2);
    expect(softbankSegmentCompositionView.source.url).toContain("softbank.jp");
  });
});

describe("softbank comparison", () => {
  it("当期のみ2観点、出典はsoftbank.jp", () => {
    expect(softbankPresentationComparison.map((v) => v.id)).toEqual([
      "stanceOnResults",
      "topics",
    ]);
    for (const viewpoint of softbankPresentationComparison) {
      expect(viewpoint.current.periodLabel).toContain("2027年3月期");
      expect(viewpoint.current.source.url).toContain("softbank.jp");
      expect(viewpoint.current.blocks.length).toBeGreaterThanOrEqual(2);
    }
  });
});
