import { movingAverageAtPeriod } from "./quarterly";
import { calendar, indexPoints } from "./ma-index";
import { companyPageEntries } from "./companies/company-registry";
import type { SourceRef } from "./schema";
type Point = { periodId: string; value: number | null };
const metrics = {
  incomeTax: "法人税等",
  costOfSales: "売上原価",
  sga: "販売費及び一般管理費",
  operatingRevenue: "売上高・営業収益",
  operatingIncome: "営業利益",
  netIncomeAttributableToOwners: "親会社帰属利益",
  operatingExpenses: "営業費用",
  capitalExpenditures: "設備投資額",
};
type Key = keyof typeof metrics;
export function comparison(entries = companyPageEntries) {
  return entries.flatMap(
    ({
      slug,
      company,
      earnings: e,
      fiscalStart,
      comparisonInputs,
      comparisonHistory,
    }) => {
      const history = comparisonHistory?.();
      function row(
        key: Key,
        label: string,
        points: readonly Point[],
        sources: readonly SourceRef[],
        anchor = "free-cash-flow-chart",
      ) {
        return {
          id: slug + ":" + key,
          slug,
          anchor,
          name: company.name,
          ticker: company.ticker,
          key,
          metric: metrics[key],
          label,
          ...indexPoints(points, fiscalStart),
          sources: [
            ...new Map(
              [...sources, ...e.movingAverageSources].map((s) => [s.url, s]),
            ).values(),
          ],
        };
      }
      const averages = history?.metrics ?? e.quarterlyMovingAverageSeries;
      const rows = averages.flatMap(
        (s) => {
          const original = e.quarterlySeries.find((q) => q.key === s.key);
          return original && Object.hasOwn(metrics, s.key)
            ? [
                row(
                  s.key,
                  s.label,
                  s.points,
                  original.sources,
                  s.key + "-chart",
                ),
              ]
            : [];
        },
      );
      const revenue = averages.find((s) => s.key === "operatingRevenue");
      const income = averages.find((s) => s.key === "operatingIncome");
      if (revenue && income) {
        const profits = new Map(income.points.map((p) => [p.periodId, p.value]));
        rows.push(
          row(
            "operatingExpenses",
            metrics.operatingExpenses,
            revenue.points.map(({ periodId, value }) => {
              const profit = profits.get(periodId);
              return {
                periodId,
                value: value == null || profit == null ? null : value - profit,
              };
            }),
            e.quarterlySeries
              .filter((s) => s.key === revenue.key || s.key === income.key)
              .flatMap((s) => s.sources),
            "expense-quarterly-heading",
          ),
        );
      }
      const cash = history?.cash ?? e.fcfMovingAveragePoints;
      rows.push(
        row(
          "capitalExpenditures",
          metrics.capitalExpenditures,
          cash.map((p) => ({ periodId: p.periodId, value: p.capitalExpenditures })),
          e.fcfSeries.sources,
        ),
      );
      for (const key of ["incomeTax", "costOfSales", "sga"] as const) {
        const tax = key === "incomeTax";
        const sourceKey = tax
          ? "earnings-adjustment-income-tax"
          : slug + "-expense-" + key;
        const series = (
          tax ? e.earningsAdjustmentQuarterlySeries : e.expenseQuarterlySeries
        )?.find((s) => s.key === sourceKey);
        const average = (
          tax
            ? e.earningsAdjustmentQuarterlyMovingAverageSeries
            : e.expenseQuarterlyMovingAverageSeries
        )?.find((s) => s.key === sourceKey);
        if (!series || !average?.points.length) continue;
        const points: Point[] = [...average.points];
        const inputs = comparisonInputs?.[key];
        if (
          inputs &&
          !points.some((p) => calendar(p.periodId, fiscalStart) === 2024 * 4)
        ) {
          const baseId = [...inputs.keys()].find(
            (id) => calendar(id, fiscalStart) === 2024 * 4,
          );
          if (baseId)
            points.unshift({
              periodId: baseId,
              value: movingAverageAtPeriod(inputs, baseId),
            });
        }
        rows.push(
          row(
            key,
            series.label,
            points,
            series.sources ?? [],
            sourceKey + "-chart",
          ),
        );
      }
      return rows;
    },
  );
}
export type Row = ReturnType<typeof comparison>[number];
