/**
 * Converts a signed profit contribution into the expense-positive display
 * convention used by company expense charts. Stored source values are not
 * changed: a normal expense (-120) becomes 120, while a reversal (+15)
 * becomes -15. Missing values and zero keep their meaning.
 */
export function expenseDisplayValue(value: number | null): number | null {
  if (value === null || value === 0) return value;
  return -value;
}

export function expenseDisplayPoints<T extends { value: number | null }>(
  points: readonly T[],
): T[] {
  return points.map((point) => ({
    ...point,
    value: expenseDisplayValue(point.value),
  }));
}
