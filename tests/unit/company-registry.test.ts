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
  it("既存4社に日立、NEC、富士通をこの順で追加する", () => {
    expect(companyPageEntries.map((entry) => entry.slug)).toEqual(["ntt", "rakuten", "kddi", "softbank", "hitachi", "nec", "fujitsu"]);
  });

  it("7社すべてで登録slug・会社slug・summary期間が一致する", () => {
    for (const entry of companyPageEntries) {
      expect(entry.company.slug).toBe(entry.slug);
      expect(entry.period).toEqual(entry.summary.period);
      expect(entry.summary.sources.length).toBeGreaterThan(0);
    }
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

  it("NTTの通常4期MAの追加出典は計算用の2023年度資料に限る", () => {
    const sources = companyPageEntries.find(({ slug }) => slug === "ntt")!.earnings.movingAverageSources;
    expect(sources).toHaveLength(4);
    expect(sources?.every((source) => source.label.startsWith("2023年度"))).toBe(true);
    expect(sources?.[1].url).toContain("39shihanki_2q.pdf");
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
    expect(kddi.earnings.description.periodRange).toContain("2024年度Q1〜2026年度Q2");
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
    expect(softbank.earnings.description.periodRange).toContain("2024年度Q1〜2026年度Q2");
    expect(softbank.earnings.description.periodRange).not.toContain("公表済み");
    expect(softbank.earnings.description.methodology).toContain("Q1が累計値");
  });

  it("4社の長期年次財務5系列を一次資料どおりに保持する", () => {
    const bySlug = new Map(companyPageEntries.map((e) => [e.slug, e.earnings.annualFinancials]));
    const seriesOf = (slug: string, key: "operatingRevenue" | "operatingIncome" | "netIncomeAttributableToOwners" | "operatingExpenses" | "capitalExpenditures") =>
      bySlug.get(slug)![key];

    for (const slug of ["ntt", "rakuten", "kddi", "softbank"]) {
      for (const key of ["operatingRevenue", "operatingIncome", "netIncomeAttributableToOwners", "operatingExpenses", "capitalExpenditures"] as const) {
        const s = seriesOf(slug, key);
        expect(s.points).toHaveLength(12);
        expect(s.retrievedAt).toBe("2026-12-28");
        expect(s.sourceName).toBe("有価証券報告書");
        expect(s.reports.length).toBeGreaterThan(0);
        for (const p of s.points) {
          expect(p.value === null || Number.isFinite(p.value)).toBe(true);
        }
      }
    }


    expect(seriesOf("ntt", "netIncomeAttributableToOwners").points.map((p) => p.value)).toEqual([518066, 737738, 800129, 909695, 854561, 855306, 916181, 1181083, 1213116, 1279521, 1000016, 1037032]);
    expect(seriesOf("rakuten", "netIncomeAttributableToOwners").points.map((p) => p.value)).toEqual([70614, 44436, 38429, 110585, 142282, -31888, -114199, -133828, -377217, -339473, -162442, -177886]);
    expect(seriesOf("kddi", "netIncomeAttributableToOwners").points.map((p) => p.value)).toEqual([395805, 494465, 546658, 572528, 617669, 639767, 651496, 672486, 651391, 600281, 655416, 707112]);
    expect(seriesOf("softbank", "netIncomeAttributableToOwners").points.map((p) => p.value)).toEqual([null, 399520, 441189, 400749, 462455, 473135, 491287, 517517, 531366, 489074, 526133, 550759]);
    expect(seriesOf("ntt", "operatingRevenue").points[0]).toMatchObject({ periodId: "2015", label: "2015年3月期", value: 11095317 });
    expect(seriesOf("ntt", "operatingRevenue").points[11]).toMatchObject({ periodId: "2026", label: "2026年3月期", value: 14409121 });
    expect(seriesOf("ntt", "operatingIncome").points[11]?.value).toBe(1706221);
    expect(seriesOf("ntt", "operatingExpenses").points[11]?.value).toBe(12702900);
    expect(seriesOf("ntt", "capitalExpenditures").points[11]?.value).toBe(2255732);
    expect(seriesOf("ntt", "capitalExpenditures").reports.some(([, url]) => url.includes("41yuho.pdf"))).toBe(true);

    expect(seriesOf("rakuten", "operatingRevenue").points[0]).toMatchObject({ periodId: "2014", label: "2014年12月期", value: 598565 });
    expect(seriesOf("rakuten", "operatingRevenue").points[11]).toMatchObject({ periodId: "2025", label: "2025年12月期", value: 2496575 });
    expect(seriesOf("rakuten", "operatingIncome").points[6]?.value).toBe(-93849);
    expect(seriesOf("rakuten", "operatingIncome").points[9]?.value).toBe(-212857);
    expect(seriesOf("rakuten", "operatingIncome").points[11]?.value).toBe(14382);
    expect(seriesOf("rakuten", "operatingExpenses").points[11]?.value).toBe(2482193);
    expect(seriesOf("rakuten", "capitalExpenditures").points[11]?.value).toBe(205968);
    expect(seriesOf("rakuten", "capitalExpenditures").reports.some(([, url]) => url.includes("dai29_yuho.pdf"))).toBe(true);

    expect(seriesOf("kddi", "operatingRevenue").points[0]).toMatchObject({ periodId: "2015", label: "2015年3月期", value: 4270094 });
    expect(seriesOf("kddi", "operatingRevenue").points[11]).toMatchObject({ periodId: "2026", label: "2026年3月期", value: 6071915 });
    expect(seriesOf("kddi", "operatingIncome").points[11]?.value).toBe(1099125);
    expect(seriesOf("kddi", "operatingExpenses").points[11]?.value).toBe(4972790);
    expect(seriesOf("kddi", "capitalExpenditures").points[11]?.value).toBe(679006);
    expect(seriesOf("kddi", "capitalExpenditures").reports.some(([, url]) => url.includes("yuho_2024_4q_r_3DuA8x.pdf"))).toBe(true);

    expect(seriesOf("softbank", "operatingRevenue").points[0]).toMatchObject({ periodId: "2015", label: "2015年3月期", value: null });
    expect(seriesOf("softbank", "operatingIncome").points[0]?.value).toBeNull();
    expect(seriesOf("softbank", "capitalExpenditures").points[0]?.value).toBeNull();
    expect(seriesOf("softbank", "operatingRevenue").points[1]).toMatchObject({ periodId: "2016", label: "2016年3月期", value: 3410595 });
    expect(seriesOf("softbank", "operatingRevenue").points[11]).toMatchObject({ periodId: "2026", label: "2026年3月期", value: 7038680 });
    expect(seriesOf("softbank", "operatingIncome").points[11]?.value).toBe(1042576);
    expect(seriesOf("softbank", "operatingExpenses").points[11]?.value).toBe(5996104);
    expect(seriesOf("softbank", "capitalExpenditures").points[11]?.value).toBe(570465);
    expect(seriesOf("softbank", "capitalExpenditures").reports.some(([, url]) => url.includes("S100EJ15.pdf"))).toBe(true);
  });
});
