/**
 * Site-calculated comparison ratios. Inputs are in millions of yen and are
 * not rounded before calculation. Percent results already include x100.
 * Missing/non-finite inputs and non-positive denominators yield null;
 * negative numerators (losses, net cash) are kept.
 */
const finite = (value: number | null): value is number =>
  value !== null && Number.isFinite(value);

/** Assumed tax rate applied uniformly to operating income for ROIC. */
export const ROIC_ASSUMED_TAX_RATE = 0.3;

export function roic(input: {
  operatingIncomeSum: number | null;
  openingInvestedCapital: number | null;
  closingInvestedCapital: number | null;
}): number | null {
  const { operatingIncomeSum, openingInvestedCapital, closingInvestedCapital } = input;
  if (!finite(operatingIncomeSum) || !finite(openingInvestedCapital) || !finite(closingInvestedCapital)) {
    return null;
  }
  const averageCapital = (openingInvestedCapital + closingInvestedCapital) / 2;
  if (averageCapital <= 0) return null;
  return (operatingIncomeSum * (1 - ROIC_ASSUMED_TAX_RATE) / averageCapital) * 100;
}

export function netProfitMargin(input: {
  attributableProfitSum: number | null;
  revenueSum: number | null;
}): number | null {
  const { attributableProfitSum, revenueSum } = input;
  if (!finite(attributableProfitSum) || !finite(revenueSum) || revenueSum <= 0) return null;
  return (attributableProfitSum / revenueSum) * 100;
}

export function netDebtToEbitda(input: {
  debt: number | null;
  cash: number | null;
  ebitdaSum: number | null;
}): number | null {
  const { debt, cash, ebitdaSum } = input;
  if (!finite(debt) || !finite(cash) || !finite(ebitdaSum) || ebitdaSum <= 0) return null;
  return (debt - cash) / ebitdaSum;
}
