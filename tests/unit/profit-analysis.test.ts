import { describe, expect, it } from "vitest";
import {
  presentationComparisonSchema,
  rakutenPresentationComparisonSchema,
  structuredStatement,
  type AnyPresentationComparison,
  type ProfitAnalysis,
} from "@/lib/data/presentation-comparison";
import { presentationComparison } from "@/lib/data/presentation-comparison";
import { rakutenPresentationComparison } from "@/lib/data/companies/rakuten-presentation-comparison";

const expectedCards = [
  {
    company: "NTT Q1",
    comparison: presentationComparison,
    term: "previous",
    period: { basis: "quarter", previous: "2025年度第1四半期", current: "2026年度第1四半期" },
    sourceFragment: "fy2026q1kessan0806.pdf",
    expected: [
      { role: "operating", previous: 405_193, current: 425_149, change: 19_956, direction: "increase" },
      { role: "attributable", previous: 259_714, current: 274_830, change: 15_116, direction: "increase" },
    ],
  },
  {
    company: "NTT H1",
    comparison: presentationComparison,
    term: "current",
    period: { basis: "cumulative", previous: "2025年度第1四半期から第2四半期", current: "2026年度第1四半期から第2四半期" },
    sourceFragment: "fy2026q2kessan1104.pdf",
    expected: [
      { role: "operating", previous: 945_029, current: 830_073, change: -114_956, direction: "decrease" },
      { role: "attributable", previous: 595_651, current: 500_193, change: -95_458, direction: "decrease" },
    ],
  },
  {
    company: "楽天 Q2",
    comparison: rakutenPresentationComparison,
    term: "previous",
    period: { basis: "quarter", previous: "2025年4月1日から6月30日", current: "2026年4月1日から6月30日" },
    sourceFragment: "26Q2tanshin_J.pdf",
    expected: [
      { role: "operating", previous: 8_834, current: 20_046, change: 11_212, direction: "increase" },
      { role: "attributable", previous: -50_964, current: 7_707, change: 58_671, direction: "lossToProfit" },
    ],
  },
  {
    company: "楽天 Q3",
    comparison: rakutenPresentationComparison,
    term: "current",
    period: { basis: "quarter", previous: "2025年7月1日から9月30日", current: "2026年7月1日から9月30日" },
    sourceFragment: "26Q3tanshin_J.pdf",
    expected: [
      { role: "operating", previous: 7_956, current: 39_484, change: 31_528, direction: "increase" },
      { role: "attributable", previous: -26_859, current: -62_697, change: -35_838, direction: "lossWidened" },
    ],
  },
] as const;

describe("決算利益分析メタデータ", () => {
  it.each(expectedCards)("$company の利益指標・比較単位・方向を別々に保持する", ({ comparison, term, period, sourceFragment, expected }) => {
    const entry = comparison[0][term];
    const analyses = entry.blocks.flatMap((block) => block.profitAnalysis ? [block.profitAnalysis] : []);

    expect(analyses).toHaveLength(2);
    expect(analyses.map(({ role }) => role)).toEqual(["operating", "attributable"]);
    for (const [index, analysis] of analyses.entries()) {
      const expectedAnalysis = expected[index]!;
      expect(analysis.metric).toBe(
        expectedAnalysis.role === "operating" ? "operatingProfit" : "profitAttributableToOwners",
      );
      expect(analysis.accountingBasis).toBe("IFRS");
      expect(analysis.period).toEqual(period);
      expect(analysis.state).toBe("available");
      expect(analysis.direction).toBe(expectedAnalysis.direction);
      expect(analysis.comparison).toEqual({
        previousValue: expectedAnalysis.previous,
        currentValue: expectedAnalysis.current,
        change: expectedAnalysis.change,
        unit: "百万円",
      });
      expect(analysis.source.url).toContain(sourceFragment);
      expect(analysis.source.docType).toBe("決算短信");
      expect(analysis.source.retrievedAt).toBe(entry.source.retrievedAt);
      expect(analysis.evidence).toContain("calculatedBridge");
      if (analysis.role === "attributable") {
        expect(analysis.evidence).not.toContain("companyAssertion");
      }
      if (analysis.bridge) {
        expect(analysis.bridge.reduce((sum, item) => sum + item.change, 0)).toBe(expectedAnalysis.change);
      }
    }
  });

  it.each([
    { direction: "increase", previousValue: 10, currentValue: 20, change: 10 },
    { direction: "decrease", previousValue: 20, currentValue: 10, change: -10 },
    { direction: "unchanged", previousValue: -10, currentValue: -10, change: 0 },
    { direction: "lossToProfit", previousValue: -10, currentValue: 5, change: 15 },
    { direction: "lossNarrowed", previousValue: -10, currentValue: -5, change: 5 },
    { direction: "lossWidened", previousValue: -5, currentValue: -10, change: -5 },
  ] as const)("$direction は比較値の符号から判定する", ({ direction, previousValue, currentValue, change }) => {
    const candidate = structuredClone(rakutenPresentationComparison) as AnyPresentationComparison;
    const operatingBlock = candidate[0].current.blocks.find(
      (block) => block.profitAnalysis?.role === "operating",
    )!;
    const analysis = operatingBlock.profitAnalysis as ProfitAnalysis;
    analysis.direction = direction;
    analysis.comparison = { previousValue, currentValue, change, unit: "百万円" };
    operatingBlock.label = {
      increase: "営業増益要因",
      decrease: "営業減益要因",
      unchanged: "営業横ばい要因",
      lossToProfit: "営業増益要因",
      lossNarrowed: "営業増益要因",
      lossWidened: "営業減益要因",
      unavailable: "営業利益要因（比較値未開示）",
    }[direction];
    const result = rakutenPresentationComparisonSchema.safeParse(candidate);
    expect(result.success).toBe(true);
  });

  it("ゼロ差と比較値欠損を区別し、矛盾する方向や欠損時の数値を拒否する", () => {
    const zero = structuredClone(rakutenPresentationComparison) as AnyPresentationComparison;
    const zeroAnalysis = zero[0].current.blocks.find((block) => block.profitAnalysis?.role === "operating")!
      .profitAnalysis as ProfitAnalysis;
    zeroAnalysis.direction = "unchanged";
    zero[0].current.blocks.find((block) => block.profitAnalysis?.role === "operating")!.label =
      "営業横ばい要因";
    zeroAnalysis.comparison = { previousValue: 0, currentValue: 0, change: 0, unit: "百万円" };
    expect(rakutenPresentationComparisonSchema.safeParse(zero).success).toBe(true);

    const misclassifiedZero = structuredClone(zero);
    const misclassifiedZeroBlock = misclassifiedZero[0].current.blocks.find(
      (block) => block.profitAnalysis?.role === "operating",
    )!;
    (misclassifiedZeroBlock.profitAnalysis as ProfitAnalysis).direction = "decrease";
    misclassifiedZeroBlock.label = "営業減益要因";
    expect(rakutenPresentationComparisonSchema.safeParse(misclassifiedZero).success).toBe(false);

    const unavailable = structuredClone(rakutenPresentationComparison) as AnyPresentationComparison;
    const unavailableAnalysis = unavailable[0].current.blocks.find((block) => block.profitAnalysis?.role === "operating")!
      .profitAnalysis as ProfitAnalysis;
    unavailableAnalysis.state = "unavailable";
    unavailableAnalysis.direction = "unavailable";
    delete unavailableAnalysis.comparison;
    delete unavailableAnalysis.bridge;
    unavailable[0].current.blocks.find((block) => block.profitAnalysis?.role === "operating")!.label =
      "営業利益要因（比較値未開示）";
    expect(rakutenPresentationComparisonSchema.safeParse(unavailable).success).toBe(true);

    const missingAsZero = structuredClone(unavailable);
    (missingAsZero[0].current.blocks.find((block) => block.profitAnalysis?.role === "operating")!
      .profitAnalysis as ProfitAnalysis).comparison = {
      previousValue: 0,
      currentValue: 0,
      change: 0,
      unit: "百万円",
    };
    expect(rakutenPresentationComparisonSchema.safeParse(missingAsZero).success).toBe(false);
  });

  it("利用可能な比較値と損益計算書ブリッジの算術不一致を拒否する", () => {
    const wrongChange = structuredClone(rakutenPresentationComparison) as AnyPresentationComparison;
    const analysis = wrongChange[0].current.blocks.find((block) => block.profitAnalysis?.role === "operating")!
      .profitAnalysis as ProfitAnalysis;
    analysis.comparison = { previousValue: 1, currentValue: 2, change: 0, unit: "百万円" };
    expect(rakutenPresentationComparisonSchema.safeParse(wrongChange).success).toBe(false);

    const wrongBridge = structuredClone(presentationComparison) as AnyPresentationComparison;
    const bridgeAnalysis = wrongBridge[0].current.blocks.find((block) => block.profitAnalysis?.role === "attributable")!
      .profitAnalysis as ProfitAnalysis;
    bridgeAnalysis.bridge = [{ label: "不整合", change: 1 }];
    expect(presentationComparisonSchema.safeParse(wrongBridge).success).toBe(false);
  });

  it.each([
    {
      field: "比較basis",
      mutate: (period: ProfitAnalysis["period"]) => {
        period.basis = "cumulative";
      },
    },
    {
      field: "前年の比較期間",
      mutate: (period: ProfitAnalysis["period"]) => {
        period.previous = "2025年7月2日から9月30日";
      },
    },
    {
      field: "当年の比較期間",
      mutate: (period: ProfitAnalysis["period"]) => {
        period.current = "2026年7月2日から9月30日";
      },
    },
  ])("同一実績カード内で営業・帰属利益の比較期間 $field がずれたら拒否する", ({ mutate }) => {
    const invalid = structuredClone(rakutenPresentationComparison) as AnyPresentationComparison;
    const attributable = invalid[0].current.blocks.find(
      (block) => block.profitAnalysis?.role === "attributable",
    )!.profitAnalysis as ProfitAnalysis;
    mutate(attributable.period);
    expect(rakutenPresentationComparisonSchema.safeParse(invalid).success).toBe(false);
  });

  it("赤字からゼロは赤字幅縮小、正の利益への転換だけを黒字化と区別する", () => {
    const fromLossToZero = structuredClone(rakutenPresentationComparison) as AnyPresentationComparison;
    const zeroBlock = fromLossToZero[0].current.blocks.find(
      (block) => block.profitAnalysis?.role === "operating",
    )!;
    const zeroAnalysis = zeroBlock.profitAnalysis as ProfitAnalysis;
    zeroAnalysis.direction = "lossNarrowed";
    zeroAnalysis.comparison = { previousValue: -10, currentValue: 0, change: 10, unit: "百万円" };
    zeroBlock.label = "営業増益要因";
    expect(rakutenPresentationComparisonSchema.safeParse(fromLossToZero).success).toBe(true);

    const falselyTurnedProfitable = structuredClone(fromLossToZero);
    const falseZeroAnalysis = falselyTurnedProfitable[0].current.blocks.find(
      (block) => block.profitAnalysis?.role === "operating",
    )!.profitAnalysis as ProfitAnalysis;
    falseZeroAnalysis.direction = "lossToProfit";
    expect(rakutenPresentationComparisonSchema.safeParse(falselyTurnedProfitable).success).toBe(false);

    const fromLossToProfit = structuredClone(fromLossToZero);
    const profitAnalysis = fromLossToProfit[0].current.blocks.find(
      (block) => block.profitAnalysis?.role === "operating",
    )!.profitAnalysis as ProfitAnalysis;
    profitAnalysis.direction = "lossToProfit";
    profitAnalysis.comparison = { previousValue: -10, currentValue: 1, change: 11, unit: "百万円" };
    expect(rakutenPresentationComparisonSchema.safeParse(fromLossToProfit).success).toBe(true);
  });

  it.each([
    {
      name: "roleとmetricの不一致",
      mutate: (comparison: AnyPresentationComparison) => {
        (comparison[0].previous.blocks.find((block) => block.profitAnalysis?.role === "operating")!
          .profitAnalysis as ProfitAnalysis).metric = "profitAttributableToOwners";
      },
    },
    {
      name: "予想スタンスへの利益メタデータ混入",
      mutate: (comparison: AnyPresentationComparison) => {
        comparison[1].current.blocks[0]!.profitAnalysis = structuredClone(
          comparison[0].current.blocks.find((block) => block.profitAnalysis?.role === "operating")!
            .profitAnalysis,
        );
      },
    },
    {
      name: "注目トピックへの利益メタデータ混入",
      mutate: (comparison: AnyPresentationComparison) => {
        comparison[2].current.blocks[0]!.profitAnalysis = structuredClone(
          comparison[0].current.blocks.find((block) => block.profitAnalysis?.role === "operating")!
            .profitAnalysis,
        );
      },
    },
    {
      name: "利益roleの重複",
      mutate: (comparison: AnyPresentationComparison) => {
        const block = comparison[0].current.blocks.find(
          (block) => block.profitAnalysis?.role === "attributable",
        )!;
        const analysis = block.profitAnalysis as ProfitAnalysis;
        analysis.role = "operating";
        analysis.metric = "operatingProfit";
        block.label = "営業減益要因";
      },
    },
    {
      name: "営業利益タグの欠落",
      mutate: (comparison: AnyPresentationComparison) => {
        const index = comparison[0].current.blocks.findIndex(
          (block) => block.profitAnalysis?.role === "operating",
        );
        delete comparison[0].current.blocks[index]!.profitAnalysis;
      },
    },
    {
      name: "帰属利益タグの欠落",
      mutate: (comparison: AnyPresentationComparison) => {
        const index = comparison[0].current.blocks.findIndex(
          (block) => block.profitAnalysis?.role === "attributable",
        );
        delete comparison[0].current.blocks[index]!.profitAnalysis;
      },
    },
    {
      name: "利益ブロックの順序逆転",
      mutate: (comparison: AnyPresentationComparison) => {
        const entry = comparison[0].current;
        [entry.blocks[2], entry.blocks[3]] = [entry.blocks[3]!, entry.blocks[2]!];
        entry.statement = structuredStatement(entry);
      },
    },
    {
      name: "利益方向と見出しの不一致",
      mutate: (comparison: AnyPresentationComparison) => {
        const operating = comparison[0].current.blocks.find(
          (block) => block.profitAnalysis?.role === "operating",
        )!;
        operating.label = "営業増益要因";
      },
    },
  ])("実績カード内の利益分析契約に反するデータを拒否する: $name", ({ mutate }) => {
    const invalid = structuredClone(presentationComparison) as AnyPresentationComparison;
    mutate(invalid);
    expect(presentationComparisonSchema.safeParse(invalid).success).toBe(false);
  });
});
