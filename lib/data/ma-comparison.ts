import { ebitdaComparison } from "./companies/ebitda-comparison";
import { indexPoints } from "./ma-index";
import { companyPageEntries } from "./companies/company-registry";
import { adjustedRoicBasis, ratioLabels, type RatioKey } from "./comparison-metric-definitions";
import { netDebtToEbitda, netProfitMargin, roic } from "./comparison-ratios";
import { quarterlyRatioBalances } from "./companies/comparison-ratio-inputs";
import type { SourceRef } from "./schema";
type Point = { periodId: string; value: number | null };
const metrics = {
  operatingRevenue: "売上高・営業収益",
  operatingIncome: "営業利益",
  netIncomeAttributableToOwners: "親会社帰属利益",
  operatingExpenses: "営業費用",
  capitalExpenditures: "設備投資額",
  ebitda: "EBITDA",
  ebitdaDepreciation: "EBITDA算出用の減価償却費等",
  ...ratioLabels,
};
type Key = keyof typeof metrics;
export function comparison(entries = companyPageEntries) {
  return entries.flatMap(
    ({
      slug,
      company,
      earnings: e,
      fiscalStart,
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
          ...((key === "operatingIncome" || key === "roic") && label !== metrics[key]
            ? { metricLabel: key === "roic" ? adjustedRoicBasis : label }
            : {}),
          ticker: company.ticker,
          key,
          metric: metrics[key],
          label,
          ...indexPoints(
            points,
            fiscalStart,
            key === "operatingIncome" || key === "netIncomeAttributableToOwners" || key === "roic" || key === "netProfitMargin"
              ? { excludeIfNegativeInPeriod: true, metricLabel: label }
              : undefined,
          ),
          sources: [
            ...new Map(
              [...sources, ...e.movingAverageSources].map((s) => [s.url, s]),
            ).values(),
          ],
        };
      }
      const rowsPushLater: ReturnType<typeof row>[] = [];
      if (slug === "ntt" || slug === "rakuten" || slug === "kddi" || slug === "softbank" || slug === "hitachi" || slug === "nec" || slug === "fujitsu") {
        const data = ebitdaComparison(slug);
        rowsPushLater.push(row("ebitda", e.ebitda.series[0].label, data.ebitda.points, data.ebitda.sources, "ebitda-chart"));
        rowsPushLater.push(row("ebitdaDepreciation", metrics.ebitdaDepreciation, data.depreciation.points, data.depreciation.sources, "earnings-summary-heading"));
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
      // 日立の調整後値は営業利益比較と概算ROICだけに使い、費用は原価と販管費から算出する。
      const adjusted = slug === "hitachi" ? history?.adjustedOperatingIncome : undefined;
      if (adjusted && !income) {
        rows.push(
          row(
            "operatingIncome",
            adjusted.label,
            adjusted.movingAverage.points,
            adjusted.sources,
            "adjustedOperatingIncome-chart",
          ),
        );
      }
      if (history?.operatingExpenses) {
        const { points, sources } = history.operatingExpenses;
        rows.push(row("operatingExpenses", metrics.operatingExpenses, points, sources, "expense-quarterly-heading"));
      } else if (revenue && income) {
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
      rows.push(...rowsPushLater);
      const balances = quarterlyRatioBalances[slug];
      if (balances && revenue) {
        const attributable = averages.find((s) => s.key === "netIncomeAttributableToOwners");
        const ebitdaAverages = slug === "ntt" || slug === "rakuten" || slug === "kddi" || slug === "softbank" || slug === "hitachi" || slug === "nec" || slug === "fujitsu"
          ? ebitdaComparison(slug).ebitda
          : null;
        const balanceByPeriod = new Map(balances.map((b) => [b.period, b]));
        const averageByPeriod = (series: typeof revenue | undefined) =>
          new Map((series?.points ?? []).map((point) => [point.periodId, point.value]));
        const revenueAvg = averageByPeriod(revenue);
        const roicIncome = new Map((adjusted?.movingAverage.points ?? income?.points ?? [])
          .map((point) => [point.periodId, point.value]));
        const attributableAvg = averageByPeriod(attributable);
        const ebitdaAvg = new Map((ebitdaAverages?.points ?? []).map((point) => [point.periodId, point.value]));
        const openingPeriod = (periodId: string) => {
          const match = periodId.match(/^fy(\d+)-q([1-4])$/);
          if (!match) return null;
          return `fy${Number(match[1]) - 1}-q${match[2]}`;
        };
        const investedCapital = (periodId: string | null) => {
          const balance = periodId ? balanceByPeriod.get(periodId) : undefined;
          return balance && balance.debt !== null && balance.equity !== null
            ? balance.debt + balance.equity
            : null;
        };
        const sum4 = (average: number | null | undefined) =>
          average == null ? null : average * 4;
        const ratioPoints = (key: RatioKey): Point[] =>
          revenue.points.map(({ periodId }) => {
            const balance = balanceByPeriod.get(periodId);
            let value: number | null = null;
            if (key === "roic") {
              value = roic({
                operatingIncomeSum: sum4(roicIncome.get(periodId)),
                openingInvestedCapital: investedCapital(openingPeriod(periodId)),
                closingInvestedCapital: investedCapital(periodId),
              });
            } else if (key === "netProfitMargin") {
              value = netProfitMargin({
                attributableProfitSum: sum4(attributableAvg.get(periodId)),
                revenueSum: sum4(revenueAvg.get(periodId)),
              });
            } else {
              value = netDebtToEbitda({
                debt: balance?.debt ?? null,
                cash: balance?.cash ?? null,
                ebitdaSum: sum4(ebitdaAvg.get(periodId)),
              });
            }
            return { periodId, value };
          });
        const flowSources = e.quarterlySeries
          .filter((series) => ["operatingRevenue", "operatingIncome", "netIncomeAttributableToOwners"].includes(series.key))
          .flatMap((series) => series.sources);
        const balanceSources = balances.flatMap((balance) => balance.sources);
        for (const key of ["roic", "netProfitMargin", "netDebtToEbitda"] as const) {
          rows.push(row(
            key,
            key === "roic" && adjusted ? `ROIC（概算・${adjustedRoicBasis}）` : ratioLabels[key],
            ratioPoints(key),
            [...flowSources, ...balanceSources,
              ...(key === "roic" ? adjusted?.sources ?? [] : []),
              ...(key === "netDebtToEbitda" ? ebitdaAverages?.sources ?? [] : [])],
            key === "netProfitMargin" ? "earnings-summary-heading" : "capital-quarterly-heading",
          ));
        }
      }
      return rows;
    },
  );
}
export type Row = ReturnType<typeof comparison>[number];
