export function calendar(id: string, start: number) {
  const m = /^fy(\d{4})-q([1-4])$/.exec(id);
  if (!m || ![1, 4, 7, 10].includes(start))
    throw Error("Invalid quarter: " + id);
  return Number(m[1]) * 4 + Number(m[2]) - 1 + (start - 1) / 3;
}
type Point = { periodId: string; value: number | null };
export function indexPoints(
  points: readonly Point[],
  start: number,
  options?: { excludeIfNegativeInPeriod?: boolean; metricLabel?: string },
) {
  const values: (number | null)[] = [];
  for (const p of points) {
    const i = calendar(p.periodId, start) - 2024 * 4;
    if (i < 0) continue;
    if (i in values) throw Error("Duplicate " + p.periodId);
    values[i] = Number.isFinite(p.value) ? p.value : null;
  }
  const b = values[0];
  const hasNegative =
    options?.excludeIfNegativeInPeriod === true &&
    values.some((v) => v != null && v < 0);
  const base = b != null && b > 0 && !hasNegative ? b : null;
  return {
    base,
    reason: b == null ? "基準データなし"
      : b === 0 ? "基準値がゼロ"
      : b < 0 ? "基準値がマイナス"
      : hasNegative ? `比較期間中の${options?.metricLabel ?? "営業利益"}の4期MAが赤字` : "",
    points: Array.from(values, (value) => {
      if (value == null) return null;
      const index = base === null ? null : (value / base) * 100;
      return { value, index: Number.isFinite(index) ? index : null };
    }),
  };
}
