import type { AnnualFinancialKey } from "./companies/annual-financials";

export type AnnualMetricKey = "personnel" | AnnualFinancialKey;

export const annualMetricKeys: readonly AnnualMetricKey[] = [
  "personnel",
  "operatingRevenue",
  "operatingIncome",
  "operatingExpenses",
  "capitalExpenditures",
];

export const annualMetricLabels: Readonly<Record<AnnualMetricKey, string>> = {
  personnel: "人件費",
  operatingRevenue: "売上高・営業収益",
  operatingIncome: "営業利益",
  operatingExpenses: "営業費用",
  capitalExpenditures: "設備投資額",
};
