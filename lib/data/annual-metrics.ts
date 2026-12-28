import type { AnnualFinancialKey } from "./companies/annual-financials";

export type AnnualMetricKey = "personnel" | AnnualFinancialKey;

export const annualMetricKeys: readonly AnnualMetricKey[] = [
  "operatingRevenue",
  "operatingIncome",
  "netIncomeAttributableToOwners",
  "operatingExpenses",
  "capitalExpenditures",
  "personnel",
];

export const annualMetricLabels: Readonly<Record<AnnualMetricKey, string>> = {
  operatingRevenue: "売上高・営業収益",
  operatingIncome: "営業利益",
  netIncomeAttributableToOwners: "親会社帰属利益",
  operatingExpenses: "営業費用",
  capitalExpenditures: "設備投資額",
  personnel: "人件費",
};

export const annualMetricShortLabels: Readonly<Record<AnnualMetricKey, string>> = {
  operatingRevenue: "売上・収益",
  operatingIncome: "営業利益",
  netIncomeAttributableToOwners: "帰属利益",
  operatingExpenses: "営業費用",
  capitalExpenditures: "設備投資",
  personnel: "人件費",
};
