import { expect, it } from "vitest";
import { annualPersonnelComparison } from "@/lib/data/annual-comparison";

it("maps real personnel data into fiscal-start years with labels and values", () => {
  const result = annualPersonnelComparison();
  expect(result.years).toEqual([2014, 2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025]);
  expect(result.rows.map((r) => r.slug)).toEqual(["ntt", "rakuten", "kddi", "softbank"]);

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
    comparisonInputs: undefined,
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
    comparisonInputs: undefined,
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
  expect(withAllNull.baseYear).toBeNull();
  expect(withAllNull.rows.map((r) => r.slug)).toEqual(["a"]);
  expect(withAllNull.rows[0].points.map((p) => p.value)).toEqual([-100, -200]);
  expect(withAllNull.rows[0].points.every((p) => p.index === null)).toBe(true);
});
