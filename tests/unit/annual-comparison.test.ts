import { expect, it } from "vitest";
import { annualPersonnelComparison } from "@/lib/data/annual-comparison";

it("maps real personnel data into fiscal-start years with labels and values", () => {
  const result = annualPersonnelComparison();
  expect(result.years).toEqual([2014, 2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025]);
  expect(result.rows.map((r) => r.slug)).toEqual(["ntt", "rakuten", "kddi", "softbank", "hitachi", "nec", "fujitsu"]);

  const bySlug = new Map(result.rows.map((r) => [r.slug, r]));
  const ntt = bySlug.get("ntt")!;
  const rakuten = bySlug.get("rakuten")!;
  const kddi = bySlug.get("kddi")!;
  const softbank = bySlug.get("softbank")!;

  expect(ntt.points[0]).toMatchObject({ year: 2014, label: "2015年3月期", value: -2280200 });
  expect(ntt.points[1]).toMatchObject({ year: 2015, label: "2016年3月期", value: -2299700 });
  expect(ntt.points[11]).toMatchObject({ year: 2025, label: "2026年3月期", value: -3214887 });

  expect(rakuten.points[0]).toMatchObject({ year: 2014, label: "2014年12月期", value: -108898 });
  expect(rakuten.points[1]).toMatchObject({ year: 2015, label: "2015年12月期", value: -133919 });
  expect(rakuten.points[11]).toMatchObject({ year: 2025, label: "2025年12月期", value: -380873 });

  expect(kddi.points[0]).toMatchObject({ year: 2014, label: "2015年3月期", value: -356326 });
  expect(kddi.points[1]).toMatchObject({ year: 2015, label: "2016年3月期", value: -377085 });
  expect(kddi.points[11]).toMatchObject({ year: 2025, label: "2026年3月期", value: -586981 });

  expect(softbank.points[0]).toMatchObject({ year: 2014, label: "2015年3月期", value: null });
  expect(softbank.points[1]).toMatchObject({ year: 2015, label: "2016年3月期", value: -175735 });
  expect(softbank.points[11]).toMatchObject({ year: 2025, label: "2026年3月期", value: -581904 });
});

it("keeps SoftBank leading null and KDDI latest value with source URL", () => {
  const result = annualPersonnelComparison();
  const bySlug = new Map(result.rows.map((r) => [r.slug, r]));
  const softbank = bySlug.get("softbank")!;
  const kddi = bySlug.get("kddi")!;

  expect(softbank.points[0]).toMatchObject({ year: 2014, value: null, label: "2015年3月期" });
  expect(softbank.points[1]).toMatchObject({ year: 2015, value: -175735 });
  expect(softbank.reports.some(([, url]) => url.includes("S100EJ15.pdf"))).toBe(true);

  expect(kddi.points[11]).toMatchObject({ year: 2025, value: -586981 });
});

it("handles missing middle point, zero, reordering, and empty/no-annual/all-null inputs", () => {
  const base = {
    fiscalStart: 4 as const,
    comparisonHistory: undefined,
    company: { slug: "a", name: "A社", ticker: "0001", officialIrUrl: "https://example.com/a" },
    period: { label: "2026年3月期" },
    summary: {} as any,
    presentation: {} as any,
    comparison: {} as any,
    earnings: {} as any,
  };

  const entries = [
    {
      ...base,
      slug: "b",
      company: { ...base.company, slug: "b", name: "B社", ticker: "0002" },
      earnings: {
        ...base.earnings,
        expenseQuarterlySeries: [{
          key: "b-personnel",
          label: "人件費",
          unit: "百万円",
          points: [],
          note: "",
          chart: { yearGroups: [], rangeLabel: "", latestNote: "" },
          annual: {
            note: "B note",
            reports: [["r", "https://example.com/b"]],
            points: [
              { periodId: "2017", label: "2017年3月期", value: -300 },
              { periodId: "2015", label: "2015年3月期", value: -100 },
            ],
          },
        }],
      },
    },
    {
      ...base,
      slug: "a",
      company: { ...base.company, slug: "a", name: "A社", ticker: "0001" },
      earnings: {
        ...base.earnings,
        expenseQuarterlySeries: [{
          key: "a-personnel",
          label: "人件費",
          unit: "百万円",
          points: [],
          note: "",
          chart: { yearGroups: [], rangeLabel: "", latestNote: "" },
          annual: {
            note: "A note",
            reports: [["r", "https://example.com/a"]],
            points: [
              { periodId: "2015", label: "2015年3月期", value: -100 },
              { periodId: "2016", label: "2016年3月期", value: 0 },
              { periodId: "2017", label: "2017年3月期", value: -200 },
            ],
          },
        }],
      },
    },
  ] as any;

  const result = annualPersonnelComparison(entries);
  expect(result.years).toEqual([2014, 2015, 2016]);
  const a = result.rows.find((r) => r.slug === "a")!;
  const b = result.rows.find((r) => r.slug === "b")!;
  expect(result.rows.map((r) => r.slug)).toEqual(["b", "a"]);
  expect(b.points.map((p) => p.value)).toEqual([-100, null, -300]);
  expect(b.points[1]).toMatchObject({ year: 2015, label: null, value: null });
  expect(a.points.map((p) => p.value)).toEqual([-100, 0, -200]);

  expect(annualPersonnelComparison([] as any)).toEqual({ baseYear: null, years: [], rows: [] });
  expect(annualPersonnelComparison([{ ...base, slug: "x", earnings: { ...base.earnings, expenseQuarterlySeries: [] } }] as any)).toEqual({ baseYear: null, years: [], rows: [] });
  expect(annualPersonnelComparison([{
    ...base, slug: "n",
    earnings: { ...base.earnings, expenseQuarterlySeries: [{ key: "n-personnel", label: "人件費", unit: "百万円", points: [], note: "", chart: { yearGroups: [], rangeLabel: "", latestNote: "" }, annual: { note: "", reports: [], points: [{ periodId: "2021", label: "2021年3月期", value: null }] } }] }
  }] as any)).toEqual({ baseYear: null, years: [2020], rows: [] });
});

it("sets 2015 as base year and computes indices with SoftBank tail toBeCloseTo", () => {
  const result = annualPersonnelComparison();
  expect(result.baseYear).toBe(2015);
  const bySlug = new Map(result.rows.map((r) => [r.slug, r]));
  const ntt = bySlug.get("ntt")!;
  const rakuten = bySlug.get("rakuten")!;
  const kddi = bySlug.get("kddi")!;
  const softbank = bySlug.get("softbank")!;

  for (const row of [ntt, rakuten, kddi, softbank]) {
    expect(row.points[1]).toMatchObject({ year: 2015, index: 100 });
  }
  expect(ntt.points[0].index).toBeCloseTo(99.2, 1);
  expect(rakuten.points[0].index).toBeCloseTo(81.3, 1);
  expect(kddi.points[0].index).toBeCloseTo(94.5, 1);
  expect(softbank.points[0].index).toBeNull();
  expect(ntt.points[11].index).toBeCloseTo(139.8, 1);
  expect(rakuten.points[11].index).toBeCloseTo(284.4, 1);
  expect(kddi.points[11].index).toBeCloseTo(155.7, 1);
  expect(softbank.points[11].index).toBeCloseTo(331.12584288844, 8);
});

it("picks base year when all non-zero, handles zero/missing around base, and no-common-base case", () => {
  const base = {
    fiscalStart: 4 as const,
    comparisonHistory: undefined,
    company: { slug: "a", name: "A社", ticker: "0001", officialIrUrl: "https://example.com/a" },
    period: { label: "2026年3月期" },
    summary: {} as any,
    presentation: {} as any,
    comparison: {} as any,
    earnings: {} as any,
  };
  const mk = (slug: string, values: (number | null)[]) => ({
    ...base,
    slug,
    company: { ...base.company, slug, name: `${slug}社` },
    earnings: {
      ...base.earnings,
      expenseQuarterlySeries: [{
        key: `${slug}-personnel`, label: "人件費", unit: "百万円", points: [], note: `${slug} note`,
        chart: { yearGroups: [], rangeLabel: "", latestNote: "" },
        annual: {
          note: `${slug} note`, reports: [[slug, `https://example.com/${slug}`]],
          points: values.map((v, i) => ({ periodId: String(2020 + i), label: `${2021 + i}年3月期`, value: v })),
        },
      }],
    },
  });

  const entries = [
    mk("a", [0, -100, 0]),
    mk("b", [-50, -200, null]),
    mk("c", [-10, -50, -100]),
  ] as any;
  const result = annualPersonnelComparison(entries);
  expect(result.baseYear).toBe(2020);
  const a = result.rows.find((r) => r.slug === "a")!;
  const b = result.rows.find((r) => r.slug === "b")!;
  expect(a.points[1].index).toBe(100);
  expect(b.points[1].index).toBe(100);
  expect(a.points[2]).toMatchObject({ value: 0, index: 0 });
  expect(b.points[2]).toMatchObject({ value: null, index: null });
  expect(a.points[0].index).toBe(0);
  expect(b.points[0].index).toBeCloseTo(25, 8);

  const noBase = annualPersonnelComparison([
    mk("a", [-100, null]),
    mk("b", [null, -200]),
  ] as any);
  expect(noBase.baseYear).toBeNull();
  expect(noBase.rows[0].points.map((p) => p.value)).toEqual([-100, null]);
  expect(noBase.rows[0].points.every((p) => p.index === null)).toBe(true);
  expect(noBase.rows[1].points.map((p) => p.value)).toEqual([null, -200]);
  expect(noBase.rows.flatMap((r) => r.points.map((p) => p.index))).toEqual([null, null, null, null]);

  const withAllNull = annualPersonnelComparison([
    mk("a", [-100, -200]),
    { ...mk("n", [null, null]), earnings: { ...mk("n", [null, null]).earnings } },
  ] as any);
  expect(withAllNull.baseYear).toBe(2019);
  expect(withAllNull.rows.map((r) => r.slug)).toEqual(["a"]);
  expect(withAllNull.rows[0].points.map((p) => p.value)).toEqual([-100, -200]);
  expect(withAllNull.rows[0].points.map((p) => p.index)).toEqual([100, 200]);
});

import { annualComparison } from "@/lib/data/annual-comparison";

function syntheticEntries(
  startYear: number,
  fiscalStart: 1 | 4,
  data: Record<string, { revenue: (number | null)[]; income: (number | null)[]; capex: (number | null)[]; attributable?: (number | null)[] }>,
) {
  return Object.entries(data).map(([slug, values]) => ({
    fiscalStart,
    slug,
    company: { slug, name: `${slug}社`, ticker: "0001", officialIrUrl: "https://example.com" },
    period: { label: "" },
    summary: {} as any,
    presentation: {} as any,
    comparison: {} as any,
    earnings: {
      annualFinancials: {
        operatingRevenue: {
          note: "revenue", reports: [], retrievedAt: "2026-12-28",
          points: values.revenue.map((v, i) => ({
            periodId: String(startYear + i),
            label: `${startYear + i}年${fiscalStart === 4 ? 3 : 12}月期`,
            value: v,
          })),
        },
        operatingIncome: {
          note: "income", reports: [], retrievedAt: "2026-12-28",
          points: values.income.map((v, i) => ({
            periodId: String(startYear + i),
            label: `${startYear + i}年${fiscalStart === 4 ? 3 : 12}月期`,
            value: v,
          })),
        },
        netIncomeAttributableToOwners: {
          note: "attributable", reports: [], retrievedAt: "2026-12-28",
          points: (values.attributable ?? values.income).map((v, i) => ({
            periodId: String(startYear + i),
            label: `${startYear + i}年${fiscalStart === 4 ? 3 : 12}月期`,
            value: v,
          })),
        },
        capitalExpenditures: {
          note: "capex", reports: [], retrievedAt: "2026-12-28",
          points: values.capex.map((v, i) => ({
            periodId: String(startYear + i),
            label: `${startYear + i}年${fiscalStart === 4 ? 3 : 12}月期`,
            value: v,
          })),
        },
      },
    },
  })) as any;
}

it("aligns fiscal-start years for mixed closing months, sorts, and keeps interior gaps", () => {
  const entries = syntheticEntries(2020, 4, {
    b: { revenue: [300, null, 500], income: [30, null, 50], capex: [3, null, 5] },
    a: { revenue: [null, 200, 400], income: [null, 20, 40], capex: [null, 2, 4] },
  });
  entries[1].fiscalStart = 1;
  const result = annualComparison("operatingRevenue", entries);
  expect(result.years).toEqual([2019, 2020, 2021, 2022]);
  expect(result.rows.map((r) => r.slug)).toEqual(["b", "a"]);
  expect(result.rows[0].points.map((p) => p.value)).toEqual([300, null, 500, null]);
  expect(result.rows[1].points.map((p) => p.value)).toEqual([null, null, 200, 400]);
});

it("uses first fully-present year as operatingIncome base and excludes companies with any loss", () => {
  const entries = syntheticEntries(2020, 4, {
    a: { revenue: [100, 100, 100], income: [100, -20, 0], capex: [1, 1, 1] },
    b: { revenue: [100, 100, 100], income: [null, 100, -25], capex: [1, 1, 1] },
    c: { revenue: [100, 100, 100], income: [null, 0, 30], capex: [1, 1, 1] },
    d: { revenue: [100, 100, 100], income: [null, 50, 60], capex: [1, 1, 1] },
  });
  const result = annualComparison("operatingIncome", entries);
  expect(result.baseYear).toBe(2020);
  const bySlug = new Map(result.rows.map((r) => [r.slug, r]));
  expect(bySlug.get("a")!.points.map((p) => p.index)).toEqual([null, null, null]);
  expect(bySlug.get("a")!.reason).toContain("0以下");
  expect(bySlug.get("b")!.points.map((p) => p.index)).toEqual([null, null, null]);
  expect(bySlug.get("c")!.points.map((p) => p.index)).toEqual([null, null, null]);
  expect(bySlug.get("d")!.points.map((p) => p.index)).toEqual([null, 100, 120]);
});

it("keeps real operatingIncome comparison excluding Rakuten with reason", () => {
  const result = annualComparison("operatingIncome");
  expect(result.baseYear).toBe(2015);
  const bySlug = new Map(result.rows.map((r) => [r.slug, r]));
  expect(bySlug.get("rakuten")!.points[0]?.value).toBe(106397);
  expect(bySlug.get("rakuten")!.points[1]?.index).toBeNull();
  expect(bySlug.get("rakuten")!.reason).toContain("営業赤字");
  expect(bySlug.get("ntt")!.points[1]?.index).toBe(100);
  expect(bySlug.get("softbank")!.points[0]?.value).toBeNull();
});

it("全年度が欠測の企業は他社の指数基準年度を失わせない", () => {
  const entries = syntheticEntries(2020, 4, {
    a: { revenue: [100, 100], income: [50, 60], capex: [1, 1] },
    n: { revenue: [100, 100], income: [null, null], capex: [1, 1] },
  });
  const result = annualComparison("operatingIncome", entries);
  expect(result.baseYear).toBe(2019);
  expect(result.rows.find((row) => row.slug === "a")?.points.find((point) => point.year === 2019)?.index).toBe(100);
  expect(result.rows.some((row) => row.slug === "n")).toBe(false);
});

it("handles loss before base, recovery, all-excluded, all-null, and no-base cases", () => {
  const preBaseLoss = syntheticEntries(2020, 4, {
    a: { revenue: [100, 100, 100], income: [-10, 50, 75], capex: [1, 1, 1] },
    b: { revenue: [100, 100, 100], income: [null, 50, 50], capex: [1, 1, 1] },
  });
  expect(annualComparison("operatingIncome", preBaseLoss).baseYear).toBe(2020);
  expect(annualComparison("operatingIncome", preBaseLoss).rows[0].points.every((p) => p.index === null)).toBe(true);

  const allExcluded = syntheticEntries(2020, 4, {
    a: { revenue: [100, 100], income: [-10, -20], capex: [1, 1] },
    b: { revenue: [100, 100], income: [null, -20], capex: [1, 1] },
  });
  const excluded = annualComparison("operatingIncome", allExcluded);
  expect(excluded.baseYear).toBe(2020);
  expect(excluded.rows.every((r) => r.reason)).toBe(true);

  const allNull = syntheticEntries(2020, 4, {
    a: { revenue: [100, 100], income: [50, 60], capex: [1, 1] },
    n: { revenue: [null, null], income: [null, null], capex: [null, null] },
  });
  expect(annualComparison("operatingRevenue", allNull).rows.map((r) => r.slug)).toEqual(["a"]);

  const noBase = syntheticEntries(2020, 4, {
    a: { revenue: [-5, 100], income: [50, 60], capex: [1, 1] },
    b: { revenue: [100, -5], income: [50, 60], capex: [1, 1] },
  });
  expect(annualComparison("operatingRevenue", noBase).baseYear).toBeNull();
});

it("checks real 2025-year comparison values and expenses formula", () => {
  const revenue = annualComparison("operatingRevenue");
  const income = annualComparison("operatingIncome");
  const expenses = annualComparison("operatingExpenses");
  const capex = annualComparison("capitalExpenditures");
  const bySlug = (r: ReturnType<typeof annualComparison>) => new Map(r.rows.map((x) => [x.slug, x]));
  expect(bySlug(revenue).get("ntt")!.points[11]).toMatchObject({ year: 2025, value: 14409121 });
  expect(bySlug(income).get("ntt")!.points[11]).toMatchObject({ year: 2025, value: 1706221 });
  expect(bySlug(expenses).get("ntt")!.points[11]).toMatchObject({ year: 2025, value: 12702900 });
  expect(bySlug(capex).get("rakuten")!.points[11]).toMatchObject({ year: 2025, value: 205968 });
});


it("excludes attributable-profit ratio for any loss year and keeps signed actuals", () => {
  const entries = syntheticEntries(2020, 4, {
    a: { revenue: [100, 100, 100], income: [10, 10, 10], capex: [1, 1, 1], attributable: [100, -1, 120] },
    b: { revenue: [100, 100, 100], income: [10, 10, 10], capex: [1, 1, 1], attributable: [100, 0, 110] },
    c: { revenue: [100, 100, 100], income: [10, 10, 10], capex: [1, 1, 1], attributable: [100, null, 90] },
  });
  const result = annualComparison("netIncomeAttributableToOwners", entries);
  expect(result.baseYear).toBe(2019);
  const bySlug = new Map(result.rows.map((r) => [r.slug, r]));
  expect(bySlug.get("a")!.points.map((p) => p.value)).toEqual([100, -1, 120]);
  expect(bySlug.get("a")!.points.map((p) => p.index)).toEqual([null, null, null]);
  expect(bySlug.get("a")!.reason).toContain("親会社帰属損失");
  expect(bySlug.get("b")!.points[0]?.index).toBe(100);
  expect(bySlug.get("b")!.points[1]?.index).toBe(0);
  expect(bySlug.get("b")!.points[2]?.index).toBeCloseTo(110, 8);
  expect(bySlug.get("c")!.points[0]?.index).toBe(100);
  expect(bySlug.get("c")!.points[1]?.index).toBeNull();
  expect(bySlug.get("c")!.points[2]?.index).toBeCloseTo(90, 8);
  expect(bySlug.get("b")!.ticker).toBe("0001");
});

it("keeps real attributable comparison excluding Rakuten with loss reason", () => {
  const result = annualComparison("netIncomeAttributableToOwners");
  expect(result.label).toBe("親会社帰属利益");
  expect(result.baseYear).toBe(2015);
  const bySlug = new Map(result.rows.map((r) => [r.slug, r]));
  expect(bySlug.get("rakuten")!.points[11]?.value).toBe(-177886);
  expect(bySlug.get("rakuten")!.points.every((p) => p.index === null)).toBe(true);
  expect(bySlug.get("rakuten")!.reason).toContain("親会社帰属損失");
  expect(bySlug.get("ntt")!.points[1]?.index).toBe(100);
  expect(bySlug.get("softbank")!.points[0]?.value).toBeNull();
  expect(bySlug.get("softbank")!.points[7]?.value).toBe(517517);
});

it("adds annual ROIC, net profit margin, and net debt/EBITDA with common base years", () => {
  const roicResult = annualComparison("roic");
  expect(roicResult.label).toBe("ROIC（概算）");
  expect(roicResult.baseYear).toBe(2023);
  const margin = annualComparison("netProfitMargin");
  expect(margin.baseYear).toBe(2015);
  const rakutenMargin = margin.rows.find((r) => r.slug === "rakuten")!;
  expect(rakutenMargin.reason).toContain("指数比較の対象外");
  expect(rakutenMargin.points.some((p) => p.value !== null && p.value < 0)).toBe(true);
  const netDebt = annualComparison("netDebtToEbitda");
  expect(netDebt.baseYear).toBe(2023);
  const ntt = netDebt.rows.find((r) => r.slug === "ntt")!;
  const basePoint = ntt.points.find((p) => p.year === 2023)!;
  // (9,591,014-982,874)/3,418,100 = 2.518
  expect(basePoint.value).toBeCloseTo(2.518, 2);
  expect(basePoint.index).toBe(100);
  // 楽天はEBITDAが負の2021・2022年度は欠測（分母0以下）。
  const rakuten = netDebt.rows.find((r) => r.slug === "rakuten")!;
  expect(rakuten.points.find((p) => p.year === 2021)?.value).toBeNull();
  expect(rakuten.points.find((p) => p.year === 2022)?.value).toBeNull();
});
