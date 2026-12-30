export function selectSegmentKeysAtLeastTenPercent<T extends string>(
  segments: readonly { key: T; revenue: number }[],
  totalRevenue: number,
): T[] {
  if (!Number.isFinite(totalRevenue) || totalRevenue <= 0) return [];
  return segments
    .filter(({ revenue }) => Number.isFinite(revenue) && revenue / totalRevenue >= 0.10)
    .map(({ key }) => key);
}

type SegmentSeriesLike = {
  key: string;
  points: readonly { periodId: string; value: number | null }[];
};

/**
 * 最新構成期の売上高比率が10%以上の区分だけを、単独・4期MAの両系列から
 * 構成（資料）順に抽出する。構成キーと四半期系列キーの対応は keyMap で与え、
 * 系列は完全なキー（`${slug}-segment-${key}`）で照合する。
 * 対象の原系列が欠けている場合は会社・期・キーを含むエラーを投げる。
 */
export function selectMajorSegmentSeries<
  S extends SegmentSeriesLike,
  M extends SegmentSeriesLike,
>(options: {
  slug: string;
  composition: {
    periodId: string;
    segments: readonly { key: string; revenue: number }[];
    totals: { revenue: number };
  };
  keyMap: Readonly<Record<string, string>>;
  standalone: readonly S[];
  movingAverage: readonly M[];
}): { standalone: S[]; movingAverage: M[] } {
  const selected = selectSegmentKeysAtLeastTenPercent(
    options.composition.segments,
    options.composition.totals.revenue,
  );
  const pick = <T extends SegmentSeriesLike>(series: readonly T[]): T[] =>
    selected.map((compositionKey) => {
      const quarterlyKey = options.keyMap[compositionKey] ?? compositionKey;
      const fullKey = `${options.slug}-segment-${quarterlyKey}`;
      const found = series.find((item) => item.key === fullKey);
      if (!found) {
        throw new Error(
          `事業別利益の原系列が不足しています: ${options.slug} ${options.composition.periodId} ${quarterlyKey} (${fullKey})`,
        );
      }
      return found;
    });
  return {
    standalone: pick(options.standalone),
    movingAverage: pick(options.movingAverage),
  };
}
