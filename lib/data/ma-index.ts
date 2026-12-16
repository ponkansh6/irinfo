export function calendar(id: string, start: number) {
  const m = /^fy(\d{4})-q([1-4])$/.exec(id);
  if (!m || ![1, 4, 7, 10].includes(start))
    throw Error("Invalid quarter: " + id);
  return Number(m[1]) * 4 + Number(m[2]) - 1 + (start - 1) / 3;
}
type Point = { periodId: string; value: number | null };
export function indexPoints(points: readonly Point[], start: number) {
  const values: (number | null)[] = [];
  for (const p of points) {
    const i = calendar(p.periodId, start) - 2024 * 4;
    if (i < 0) continue;
    if (i in values) throw Error("Duplicate " + p.periodId);
    values[i] = Number.isFinite(p.value) ? p.value : null;
  }
  const b = values[0];
  if (b == null || b <= 0)
    return {
      base: null,
      reason:
        b == null
          ? "基準データなし"
          : b === 0
            ? "基準値がゼロ"
            : "基準値がマイナス",
      points: [],
    };
  return {
    base: b,
    reason: "",
    points: Array.from(values, (v) => {
      const index = v == null ? NaN : (v / b) * 100;
      return Number.isFinite(index) ? { index, value: v } : null;
    }),
  };
}
