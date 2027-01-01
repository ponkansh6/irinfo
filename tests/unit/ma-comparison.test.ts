import { expect, it } from "vitest";
import { calendar, indexPoints } from "@/lib/data/ma-index";
import { comparison } from "@/lib/data/ma-comparison";
import { companyPageEntries } from "@/lib/data/companies/company-registry";

it("aligns fiscal quarters to January 2024", () => {
  expect(calendar("fy2023-q4", 4)).toBe(8096);
  expect(calendar("fy2024-q1", 1)).toBe(8096);
  expect(calendar("fy2024-q1", 4)).toBe(8097);
  expect(() => calendar("fy2024-q5", 4)).toThrow();
});

it("追加企業のEBITDAを基準期から比較し各社の出典へリンクする", () => {
  const rows = comparison();
  const hitachi = rows.find((row) => row.id === "hitachi:ebitda")!;
  const nec = rows.find((row) => row.id === "nec:ebitda")!;
  expect(hitachi.base).toBe((243500 + 343900 + 430900 + 292200) / 4);
  expect(nec.base).toBe((1005858 - 814013 + 187700) / 4);
  expect(hitachi.sources.some((source) => source.url.includes("hitachi"))).toBe(true);
  expect(nec.sources.every((source) => !source.url.includes("rakuten"))).toBe(true);
});
it("uses trailing averages and only shared metrics", () => {
  const rows = comparison();
  const base = (id: string) => rows.find((r) => r.id === id)?.base;
  expect(base("ntt:operatingRevenue")).toBe(3343642.25);
  expect(base("rakuten:operatingRevenue")).toBe(527326);
  expect(base("rakuten:operatingIncome")).toBeNull();
  expect(rows.some((r) => r.metric.includes("営業CF"))).toBe(false);
  expect(base("softbank:capitalExpenditures")).toBe(138518.5);
  expect(base("ntt:operatingExpenses")).toBe(
    3343642.25 - base("ntt:operatingIncome")!,
  );
  // 2023年通期から前年Q1を除き、2024年Q1を加えた営業損失は169,935百万円。
  expect(base("rakuten:operatingExpenses")).toBe(569809.75);
  expect(rows.some((r) => /segment|freeCashFlow|finance-net/i.test(r.id))).toBe(
    false,
  );
});

it("keeps losses after a positive base and leaves gaps", () => {
  const points = [80, 100, null, -20].map((value, i) => ({
    periodId: "fy2024-q" + (i + 1),
    value,
  }));
  expect(indexPoints(points, 1).points.map((p) => p?.index)).toEqual([
    100,
    125,
    undefined,
    -25,
  ]);
  for (const value of [0, -80, null, Infinity]) {
    expect(indexPoints([{ ...points[0], value }], 1).base).toBeNull();
  }
  expect(() => indexPoints([...points, points[0]], 1)).toThrow();
});

it("does not expose cost of sales, SGA, or income tax in MA comparison", () => {
  const rows = comparison();
  for (const key of ["incomeTax", "costOfSales", "sga"]) {
    expect(rows.some((r) => (r.key as string) === key)).toBe(false);
  }
  const sample = companyPageEntries.find((c) => c.slug === "rakuten")!;
  const fifth = {
    ...sample,
    slug: "sample",
    earnings: {
      ...sample.earnings,
      earningsAdjustmentQuarterlyMovingAverageSeries:
        sample.earnings.earningsAdjustmentQuarterlyMovingAverageSeries!.map(
          (s) => ({ ...s, points: s.points.map((p) => ({ ...p, value: 25 })) }),
        ),
    },
  };
  const extra = comparison([...companyPageEntries, fifth]);
  expect(extra.some((r) => (r.key as string) === "incomeTax")).toBe(false);
  expect(extra.filter((r) => r.key === "operatingRevenue")).toHaveLength(companyPageEntries.length + 1);
  // 個社側の税・費用系列は残る。
  expect(sample.earnings.earningsAdjustmentQuarterlySeries?.some((s) => s.key === "earnings-adjustment-income-tax")).toBe(true);
});

it.each(["ntt", "rakuten", "kddi", "softbank"])(
  "%s: checks expense amounts and indices by calendar quarter and retains capex",
  (slug) => {
    const company = companyPageEntries.find((c) => c.slug === slug)!;
    const rows = comparison([company]);
    const expenses = rows.find((r) => r.key === "operatingExpenses")!;
    const capex = rows.find((r) => r.key === "capitalExpenditures")!;
    const history = company.comparisonHistory?.();
    const metrics = history?.metrics ?? company.earnings.quarterlyMovingAverageSeries;
    const revenue = metrics.find((s) => s.key === "operatingRevenue")!;
    const income = metrics.find((s) => s.key === "operatingIncome")!;
    const cash = history?.cash ?? company.earnings.fcfMovingAveragePoints;
    const first = slug === "rakuten" ? "fy2024-q1" : "fy2023-q4";
    const periods = revenue.points.filter((p) => p.periodId >= first);
    expect(periods[0].periodId).toBe(first);
    expect(expenses.points).toHaveLength(periods.length);
    expect(capex.points).toHaveLength(periods.length);
    for (const [i, p] of periods.entries()) {
      const profit = income.points.find((q) => q.periodId === p.periodId)!;
      expect(p.value).toBeTypeOf("number");
      expect(profit.value).toBeTypeOf("number");
      const value = p.value! - profit.value!;
      if (i === 0) expect(expenses.base).toBe(value);
      expect(expenses.points[i]?.value).toBe(value);
      expect(expenses.points[i]?.index).toBeCloseTo(100 * value / expenses.base!, 8);
      expect(capex.points[i]?.value).toBe(
        cash.find((q) => q.periodId === p.periodId)!.capitalExpenditures,
      );
    }
  },
);

it.each(["operatingRevenue", "operatingIncome"])(
  "leaves a gap for missing %s without shifting subsequent quarters",
  (key) => {
    const company = companyPageEntries.find((c) => c.slug === "rakuten")!;
    const earnings = company.earnings;
    const quarterlyMovingAverageSeries = earnings.quarterlyMovingAverageSeries.map(
      (s) => s.key !== key ? s : {
        ...s,
        points: s.points
          .filter((p) => p.periodId !== "fy2024-q2")
          .map((p) => p.periodId === "fy2024-q3" ? { ...p, value: null } : p),
      },
    );
    const rows = comparison([{
      ...company,
      earnings: { ...earnings, quarterlyMovingAverageSeries },
    }]);
    const expenses = rows.find((r) => r.key === "operatingExpenses")!;
    const original = comparison([company]).find((r) => r.key === "operatingExpenses")!;
    expect(expenses.points.slice(1, 3)).toEqual([null, null]);
    expect(expenses.points.slice(3)).toEqual(original.points.slice(3));
  },
);

it("compares EBITDA and its depreciation add-back using the 2024 calendar base", () => {
  const rows = comparison();
  const expected = {
    ntt: [854550, 358200],
    rakuten: [49361, 76741.5],
    kddi: [416274.75, 171100.75],
    softbank: [416900, 192275],
  } as const;
  for (const [slug, [ebitda, depreciation]] of Object.entries(expected)) {
    for (const [key, base] of [["ebitda", ebitda], ["ebitdaDepreciation", depreciation]] as const) {
      const row = rows.find((r) => r.id === `${slug}:${key}`)!;
      expect(row.base).toBe(base);
      expect(row.points[0]?.index).toBe(100);
      expect(row.points.length).toBeGreaterThan(9);
      expect(row.sources.length).toBeGreaterThan(0);
    }
  }
});

it("keeps the latest four-quarter averages for EBITDA and depreciation add-backs", () => {
  const expected = {
    ntt: [834625, 401425],
    rakuten: [120427, 76710.25],
    kddi: [482152.75, 172467],
    softbank: [479700, 209225],
  } as const;
  const rows = comparison();
  for (const [slug, values] of Object.entries(expected)) {
    for (const [index, key] of ["ebitda", "ebitdaDepreciation"].entries()) {
      const row = rows.find((candidate) => candidate.id === `${slug}:${key}`)!;
      expect(row.points.at(-1)?.value).toBe(values[index]);
    }
  }
});

it.each([-80, 0])("keeps actual amounts with base %i", (value) => {
  const result = indexPoints([value, null, 20].map((v, i) => ({
    periodId: "fy2024-q" + (i + 1), value: v,
  })), 1);
  expect(result.base).toBeNull();
  expect(result.points).toEqual([{ value, index: null }, null, { value: 20, index: null }]);
});

it("excludes operatingIncome with a negative 4-quarter MA in the display period for the whole period", () => {
  const pts = (values: (number | null)[]) => values.map((v, i) => ({ periodId: `fy2024-q${i + 1}`, value: v }));
  const negative = indexPoints(pts([80, -20, null, 100]), 1, { excludeIfNegativeInPeriod: true });
  expect(negative.base).toBeNull();
  expect(negative.reason).toBe("比較期間中の営業利益の4期MAが赤字");
  expect(negative.points.map((p) => p && p.value)).toEqual([80, -20, null, 100]);
  expect(negative.points.map((p) => p && p.index)).toEqual([null, null, null, null]);

  const zero = indexPoints(pts([80, 0, null, 100]), 1, { excludeIfNegativeInPeriod: true });
  expect(zero.base).toBe(80);
  expect(zero.points.map((p) => p && p.index)).toEqual([100, 0, null, 125]);

  const beforeStart = indexPoints(
    [{ periodId: "fy2023-q4", value: -999 }, ...pts([80, 100, 120, 140])],
    1,
    { excludeIfNegativeInPeriod: true },
  );
  expect(beforeStart.base).toBe(80);
  expect(beforeStart.points.at(-1)?.index).toBe(175);

  const defaultUnchanged = indexPoints(pts([80, -20, null, 100]), 1);
  expect(defaultUnchanged.base).toBe(80);
  expect(defaultUnchanged.points[1]?.index).toBe(-25);
});

it("passes operatingIncome negative-period exclusion through comparison()", () => {
  const rows = comparison();
  const bySlug = new Map(rows.filter((r) => r.key === "operatingIncome").map((r) => [r.slug, r]));
  expect(bySlug.get("rakuten")!.base).toBeNull();
  expect(bySlug.get("rakuten")!.reason).toBe("基準値がマイナス");
  for (const slug of ["ntt", "kddi", "softbank"]) {
    expect(bySlug.get(slug)!.base).toBeGreaterThan(0);
    expect(bySlug.get(slug)!.reason).toBe("");
  }
});


it("excludes attributable-profit MA index after a mid-period loss, with metric name in reason", () => {
  const pts = (values: (number | null)[]) => values.map((value, i) => ({ periodId: "fy2024-q" + (i + 1), value }));
  const loss = indexPoints(pts([100, -10, 120]), 1, { excludeIfNegativeInPeriod: true, metricLabel: "親会社帰属利益" });
  expect(loss.base).toBeNull();
  expect(loss.reason).toContain("親会社帰属利益");
  expect(loss.points.map((p) => p?.value)).toEqual([100, -10, 120]);
  expect(loss.points.every((p) => p?.index === null)).toBe(true);
  // negative only before the base period does not exclude
  const preBase = indexPoints(
    [{ periodId: "fy2023-q4", value: -50 }, ...pts([100, 110])],
    1,
    { excludeIfNegativeInPeriod: true, metricLabel: "親会社帰属利益" },
  );
  expect(preBase.base).toBe(100);
  // without the flag (other metrics) a loss keeps its index
  expect(indexPoints(pts([100, -10]), 1).points[1]?.index).toBe(-10);
  const rows = comparison();
  expect(rows.find((r) => r.id === "rakuten:netIncomeAttributableToOwners")?.base).toBeNull();
  expect(rows.find((r) => r.id === "rakuten:netIncomeAttributableToOwners")?.reason).toMatch(/親会社帰属利益|基準値/);
  expect(rows.find((r) => r.id === "ntt:netIncomeAttributableToOwners")?.base).not.toBeNull();
});

it("adds ROIC, net profit margin, and net debt/EBITDA with hand-checked bases", () => {
  const rows = comparison();
  for (const key of ["roic", "netProfitMargin", "netDebtToEbitda"]) {
    expect(rows.filter((r) => r.key === key)).toHaveLength(companyPageEntries.length);
  }
  const row = (id: string) => rows.find((r) => r.id === id)!;
  // ネットデット/EBITDA基準期（2024年1〜3月）手計算:
  // NTT (9,591,014-982,874)/(854,550*4)=2.518、楽天 (1,764,668-174,255)/(49,361*4)=8.050
  // KDDI (1,873,303-212,826)/(416,274.75*4)=0.997、ソフトバンク (4,461,300-574,900)/(416,900*4)=2.331
  expect(row("ntt:netDebtToEbitda").points[0]?.value).toBeCloseTo(2.518, 2);
  expect(row("rakuten:netDebtToEbitda").points[0]?.value).toBeCloseTo(8.050, 2);
  expect(row("kddi:netDebtToEbitda").points[0]?.value).toBeCloseTo(0.997, 2);
  expect(row("softbank:netDebtToEbitda").points[0]?.value).toBeCloseTo(2.331, 2);
  for (const slug of ["ntt", "rakuten", "kddi", "softbank"]) {
    expect(row(`${slug}:netDebtToEbitda`).points[0]?.index).toBe(100);
  }
  // 楽天は基準期の営業赤字・帰属損失のためROIC・純利益率は実数のみ。
  expect(row("rakuten:roic").points[0]?.value).toBeLessThan(0);
  expect(row("rakuten:roic").base).toBeNull();
  expect(row("rakuten:netProfitMargin").points[0]?.value).toBeLessThan(0);
  expect(row("rakuten:netProfitMargin").base).toBeNull();
  for (const slug of ["ntt", "kddi", "softbank"]) {
    expect(row(`${slug}:roic`).base).toBeGreaterThan(0);
    expect(row(`${slug}:netProfitMargin`).base).toBeGreaterThan(0);
  }
  expect(row("ntt:roic").sources.length).toBeGreaterThan(0);
  // 期首残高（4期前）が揃い、2024年度Q2〜Q4も欠測にならない。
  for (const slug of ["ntt", "rakuten", "kddi", "softbank"]) {
    for (const index of [1, 2, 3]) {
      expect(typeof row(`${slug}:roic`).points[index]?.value).toBe("number");
    }
  }
});

it("日立の調整後営業利益を営業利益比較に1行だけ出す", () => {
  const rows = comparison();
  const hitachi = rows.filter((row) => row.id === "hitachi:operatingIncome");
  expect(hitachi).toHaveLength(1);
  const row = hitachi[0];
  expect(row.label).toBe("調整後営業利益");
  expect(row.base).toBe(188925);
  expect(row.points[0]?.index).toBe(100);
  expect(row.points.at(-1)?.value).toBe(333550);
  expect(row.anchor).toBe("adjustedOperatingIncome-chart");
  expect(row.sources.some((source) => source.url.includes("hitachi"))).toBe(true);
  const without = comparison(companyPageEntries.filter((entry) => entry.slug !== "hitachi"));
  expect(without.some((r) => r.id === "hitachi:operatingIncome")).toBe(false);
  // ROICは調整後営業利益ベースの概算として別に接続する。
  const roicRow = rows.find((r) => r.id === "hitachi:roic");
  expect(roicRow?.points).toHaveLength(11);
  expect(roicRow?.points.every((point) => typeof point?.value === "number")).toBe(true);
  expect(roicRow?.base).toBe(roicRow?.points[0]?.value);
  expect(roicRow?.points[0]?.index).toBe(100);
  // 他社の営業利益の基準値は日立追加で変わらない。
  for (const slug of ["ntt", "rakuten", "kddi", "softbank", "nec", "fujitsu"]) {
    expect(rows.find((r) => r.id === `${slug}:operatingIncome`)?.base, slug)
      .toBe(without.find((r) => r.id === `${slug}:operatingIncome`)?.base);
  }
});

it("日立の営業費用は原価と販管費から基準期を含む11期を計算する", () => {
  const expenses = comparison().filter((row) => row.id === "hitachi:operatingExpenses");
  expect(expenses).toHaveLength(1);
  const [row] = expenses;
  expect(row.anchor).toBe("expense-quarterly-heading");
  expect(row.points).toHaveLength(11);
  expect(row.points[0]).toEqual({ value: 2_243_225, index: 100 });
  expect(row.points[8]?.value).toBe(2_346_876.5);
  expect(row.sources.some((source) => source.url.includes("2024_An.pdf"))).toBe(true);
  const series = companyPageEntries.find((entry) => entry.slug === "hitachi")!.earnings.expenseQuarterlyMovingAverageSeries!;
  for (const [i, point] of row.points.slice(1).entries()) {
    expect(point?.value).toBe(-series[0].points[i].value! - series[1].points[i].value!);
  }
});
