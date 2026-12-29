import { expect, it } from "vitest";
import {
  netDebtToEbitda,
  netProfitMargin,
  roic,
} from "@/lib/data/comparison-ratios";

it("ROICは直近4四半期営業利益合計×0.7を期首・期末投下資本平均で割る", () => {
  // 4期平均25 => 合計100。投下資本平均500。100×0.7/500=14%。
  expect(roic({ operatingIncomeSum: 100, openingInvestedCapital: 400, closingInvestedCapital: 600 })).toBeCloseTo(14);
  expect(roic({ operatingIncomeSum: -100, openingInvestedCapital: 400, closingInvestedCapital: 600 })).toBeCloseTo(-14);
});

it("純利益率は比率の単純平均ではなく合計同士で割る", () => {
  // 売上[100,100,100,700]、帰属[10,10,10,0] => 30/1000=3%（単純平均7.5%ではない）。
  expect(netProfitMargin({ attributableProfitSum: 30, revenueSum: 1000 })).toBeCloseTo(3);
  expect(netProfitMargin({ attributableProfitSum: 0, revenueSum: 1000 })).toBe(0);
});

it("ネットデット/EBITDAは期末純負債を直近4四半期EBITDA合計で割る", () => {
  // 負債800、現金200、EBITDA平均50 => 合計200。600/200=3倍。
  expect(netDebtToEbitda({ debt: 800, cash: 200, ebitdaSum: 200 })).toBeCloseTo(3);
  expect(netDebtToEbitda({ debt: 800, cash: 900, ebitdaSum: 200 })).toBeCloseTo(-0.5);
});

it("欠落・非有限・分母0以下はnullにする", () => {
  expect(roic({ operatingIncomeSum: null, openingInvestedCapital: 400, closingInvestedCapital: 600 })).toBeNull();
  expect(roic({ operatingIncomeSum: 100, openingInvestedCapital: null, closingInvestedCapital: 600 })).toBeNull();
  expect(roic({ operatingIncomeSum: 100, openingInvestedCapital: -600, closingInvestedCapital: 600 })).toBeNull();
  expect(netProfitMargin({ attributableProfitSum: 30, revenueSum: 0 })).toBeNull();
  expect(netProfitMargin({ attributableProfitSum: 30, revenueSum: -1000 })).toBeNull();
  expect(netDebtToEbitda({ debt: 800, cash: null, ebitdaSum: 200 })).toBeNull();
  expect(netDebtToEbitda({ debt: 800, cash: 200, ebitdaSum: 0 })).toBeNull();
  expect(netDebtToEbitda({ debt: Number.NaN, cash: 200, ebitdaSum: 200 })).toBeNull();
  expect(netDebtToEbitda({ debt: 800, cash: 200, ebitdaSum: Number.POSITIVE_INFINITY })).toBeNull();
});
