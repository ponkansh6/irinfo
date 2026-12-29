import { companyColors } from "@/components/company-colors";
import { formatMetricValue } from "@/components/earnings-summary/metric-value";
import type { QuarterlyMovingAveragePoint } from "@/lib/data/quarterly";

export function RevenueTrend({ slug, points }: {
  slug: string;
  points: readonly QuarterlyMovingAveragePoint<string>[];
}) {
  const recent = points.slice(-8);
  const amounts = recent.map(({ value }) => value).filter((value) => value !== null);
  if (amounts.length < 2 || amounts.length !== recent.length) return <>—</>;

  const min = Math.min(...amounts);
  const max = Math.max(...amounts);
  const y = (value: number) => max === min ? 22 : 38 - (value - min) / (max - min) * 32;
  const line = amounts.map((value, index) =>
    `${4 + index * 120 / (amounts.length - 1)},${y(value)}`
  ).join(" ");
  const label = recent.map((p) => `${p.label} ${formatMetricValue(p)}`).join("、");

  return (
    <svg viewBox="0 0 128 44" role="img" aria-label={`売上の4期移動平均、${label}`}
      color={companyColors.get(slug) ?? "currentColor"}>
      <polygon points={`4,44 ${line} 124,44`} fill="currentColor" opacity=".08" />
      <polyline points={line} fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx="124" cy={y(amounts[amounts.length - 1])} r="3.5" fill="currentColor" />
    </svg>
  );
}
