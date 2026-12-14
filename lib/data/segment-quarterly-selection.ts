export function selectSegmentKeysAtLeastTenPercent<T extends string>(
  segments: readonly { key: T; revenue: number }[],
  totalRevenue: number,
): T[] {
  return segments
    .filter(({ revenue }) => revenue / totalRevenue >= 0.10)
    .map(({ key }) => key);
}
