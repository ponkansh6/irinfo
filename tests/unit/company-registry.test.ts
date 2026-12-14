import { describe, expect, it } from "vitest";
import { companyPageEntries } from "@/lib/data/companies/company-registry";
import { nttCompany, nttEarningsSummary, nttPresentation } from "@/lib/data/companies/ntt";
import { presentationComparison } from "@/lib/data/presentation-comparison";
import {
  rakutenCompany,
  rakutenEarningsSummary,
  rakutenPresentation,
} from "@/lib/data/companies/rakuten";
import { rakutenPresentationComparison } from "@/lib/data/companies/rakuten-presentation-comparison";
import {
  kddiCompany,
  kddiEarningsSummary,
  kddiPresentation,
} from "@/lib/data/companies/kddi";
import { kddiPresentationComparison } from "@/lib/data/companies/kddi-presentation-comparison";
import {
  softbankCompany,
  softbankEarningsSummary,
  softbankPresentation,
} from "@/lib/data/companies/softbank";
import { softbankPresentationComparison } from "@/lib/data/companies/softbank-presentation-comparison";

describe("companyPageEntries", () => {
  it("ntt, rakuten, kddi, softbank の4件をこの順で持つ", () => {
    expect(companyPageEntries.map((entry) => entry.slug)).toEqual(["ntt", "rakuten", "kddi", "softbank"]);
  });

  it("NTT entry は既存オブジェクトをそのまま参照する", () => {
    const ntt = companyPageEntries[0]!;
    expect(ntt.company).toBe(nttCompany);
    expect(ntt.summary).toBe(nttEarningsSummary);
    expect(ntt.presentation).toBe(nttPresentation);
    expect(ntt.comparison).toBe(presentationComparison);
    expect(ntt.earnings.quarterlySeries).toHaveLength(3);
    expect(ntt.earnings.quarterlySeries[0]!.points).toHaveLength(10);
    expect(ntt.earnings.fcfSeries.points).toHaveLength(10);
    expect(ntt.earnings.description.periodRange).toContain("2024年度Q1〜2026年度Q2");
    expect(ntt.earnings.description.periodRange).not.toContain("公表済み");
    expect(ntt.earnings.description.methodology).toContain("Q1が累計値");
    expect(ntt.earnings.description.methodology).toContain("Q2以降は直前四半期までの累計値との差");
  });

  it("楽天 entry は楽天のデータ一式を参照する", () => {
    const rakuten = companyPageEntries[1]!;
    expect(rakuten.company).toBe(rakutenCompany);
    expect(rakuten.summary).toBe(rakutenEarningsSummary);
    expect(rakuten.presentation).toBe(rakutenPresentation);
    expect(rakuten.comparison).toBe(rakutenPresentationComparison);
    expect(rakuten.period).toBe(rakutenEarningsSummary.period);
    expect(rakuten.earnings.quarterlySeries[0]!.points).toHaveLength(11);
    expect(rakuten.earnings.fcfSeries.points).toHaveLength(11);
    expect(rakuten.earnings.segmentComposition.periods).toHaveLength(2);
    expect(rakuten.earnings.description.periodRange).toContain("2024年12月期Q1〜2026年12月期Q3");
    expect(rakuten.earnings.description.periodRange).not.toContain("公表済み");
    expect(rakuten.earnings.description.methodology).toContain("公式データシート");
  });

  it("会社間で出典URLが交差しない", () => {
    const urlsOf = (entry: (typeof companyPageEntries)[number]) =>
      [
        ...entry.earnings.quarterlySeries.flatMap((s) => s.sources),
        ...entry.earnings.fcfSeries.sources,
        entry.earnings.segmentComposition.source,
        ...entry.summary.sources,
      ].map((source) => source.url);
    for (const url of urlsOf(companyPageEntries[0]!)) {
      expect(url).toContain("group.ntt");
    }
    for (const url of urlsOf(companyPageEntries[1]!)) {
      expect(url).toContain("corp.rakuten.co.jp");
    }
    for (const url of urlsOf(companyPageEntries[2]!)) {
      expect(url).toContain("kddi.com");
    }
    for (const url of urlsOf(companyPageEntries[3]!)) {
      expect(url).toContain("softbank.jp");
      expect(url).not.toContain("group.softbank");
    }
  });

  it("KDDI entry はKDDIのデータ一式を参照する", () => {
    const kddi = companyPageEntries[2]!;
    expect(kddi.company).toBe(kddiCompany);
    expect(kddi.summary).toBe(kddiEarningsSummary);
    expect(kddi.presentation).toBe(kddiPresentation);
    expect(kddi.comparison).toBe(kddiPresentationComparison);
    expect(kddi.period).toBe(kddiEarningsSummary.period);
    expect(kddi.earnings.quarterlySeries).toHaveLength(3);
    expect(kddi.earnings.quarterlySeries[0]!.points).toHaveLength(10);
    expect(kddi.earnings.fcfSeries.points).toHaveLength(10);
    expect(kddi.earnings.quarterlyMovingAverageSeries[0]!.points).toHaveLength(10);
    expect(kddi.earnings.fcfMovingAveragePoints).toHaveLength(10);
    expect(kddi.earnings.segmentComposition.periods).toHaveLength(2);
    expect(kddi.earnings.description.periodRange).toContain("2025年3月期Q1〜2027年3月期Q2");
    expect(kddi.earnings.description.periodRange).not.toContain("公表済み");
    expect(kddi.earnings.description.methodology).toContain("Q1が累計値");
    expect(kddi.earnings.description.methodology).toContain("訂正");
  });

  it("ソフトバンク entry はソフトバンクのデータ一式を参照する", () => {
    const softbank = companyPageEntries[3]!;
    expect(softbank.company).toBe(softbankCompany);
    expect(softbank.summary).toBe(softbankEarningsSummary);
    expect(softbank.presentation).toBe(softbankPresentation);
    expect(softbank.comparison).toBe(softbankPresentationComparison);
    expect(softbank.period).toBe(softbankEarningsSummary.period);
    expect(softbank.earnings.quarterlySeries).toHaveLength(3);
    expect(softbank.earnings.quarterlySeries[0]!.points).toHaveLength(10);
    expect(softbank.earnings.fcfSeries.points).toHaveLength(10);
    expect(softbank.earnings.quarterlyMovingAverageSeries[0]!.points).toHaveLength(10);
    expect(softbank.earnings.fcfMovingAveragePoints).toHaveLength(10);
    expect(softbank.earnings.segmentComposition.periods).toHaveLength(2);
    expect(softbank.earnings.description.periodRange).toContain("2025年3月期Q1〜2027年3月期Q2");
    expect(softbank.earnings.description.periodRange).not.toContain("公表済み");
    expect(softbank.earnings.description.methodology).toContain("Q1が累計値");
  });
});
