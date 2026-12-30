import type { FinancialMetric } from "@/lib/data/schema";

/**
 * 一覧の営業利益セルに表示する指標を選ぶ。
 * 共通の営業利益が有限値ならそれを優先し、欠測で日立かつ調整後営業利益が
 * 有限値の場合だけ調整後を使う（0・負数も有効）。他社では調整後を採用しない。
 */
export function selectHomeOperatingProfit(
  slug: string,
  metrics: readonly FinancialMetric[],
): FinancialMetric | undefined {
  const common = metrics.find((metric) => metric.key === "operatingIncome");
  if (common && common.value !== null && Number.isFinite(common.value)) return common;
  if (slug === "hitachi") {
    const adjusted = metrics.find((metric) => metric.key === "adjustedOperatingIncome");
    if (adjusted && adjusted.value !== null && Number.isFinite(adjusted.value)) return adjusted;
  }
  return common;
}
