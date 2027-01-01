import { fy2024To2026Q2Chart, movingAverageAtPeriod, type QuarterlyChartMovingAverageSeries, type QuarterlyChartSeries } from "@/lib/data/quarterly";
import type { SourceRef } from "@/lib/data/schema";
import { fujitsuCumulativeRecords } from "./fujitsu-quarterly";
import { hitachiCumulativeRecords } from "./hitachi-quarterly";

const periodIds = [
  "fy2023-q1", "fy2023-q2", "fy2023-q3", "fy2023-q4",
  "fy2024-q1", "fy2024-q2", "fy2024-q3", "fy2024-q4",
  "fy2025-q1", "fy2025-q2", "fy2025-q3", "fy2025-q4",
  "fy2026-q1", "fy2026-q2",
] as const;

type Cumulative = readonly (number | null)[];

/** 累計費用（正額）を単独四半期の負の寄与へ変換する。欠測はnullのまま。 */
function standalone(cumulative: Cumulative): (number | null)[] {
  return cumulative.map((value, index) => {
    if (value === null) return null;
    if (index % 4 === 0) return -value;
    const previous = cumulative[index - 1];
    return previous === null || previous === undefined ? null : -(value - previous);
  });
}

function buildExpense(slug: string, note: string, sources: readonly SourceRef[], cost: Cumulative, sga: Cumulative) {
  const inputs = [
    { key: "costOfSales", label: "売上原価", values: standalone(cost) },
    { key: "sga", label: "販売費及び一般管理費", values: standalone(sga) },
  ];
  const display = periodIds.slice(4).map((periodId, index) => {
    const fiscalYear = 2024 + Math.floor(index / 4);
    const quarter = (index % 4 + 1) as 1 | 2 | 3 | 4;
    return { periodId, fiscalYear, quarter, label: `${fiscalYear}年度 Q${quarter}`, unit: "百万円" as const };
  });
  const series: QuarterlyChartSeries[] = inputs.map(({ key, label, values }) => ({
    key: `${slug}-expense-${key}`, label, unit: "百万円", note,
    chart: fy2024To2026Q2Chart, latestNote: fy2024To2026Q2Chart.latestNote, sources,
    points: display.map((point, index) => ({ ...point, value: values[index + 4] ?? null })),
  }));
  const averages = inputs.map(({ values }) => {
    const history = new Map<string, number>();
    periodIds.forEach((periodId, index) => {
      const value = values[index];
      if (value != null && Number.isFinite(value)) history.set(periodId, value);
    });
    return periodIds.slice(3).map((periodId) => movingAverageAtPeriod(history, periodId));
  });
  const movingAverageSeries: QuarterlyChartMovingAverageSeries[] = inputs.map(({ key, label }, item) => ({
    key: `${slug}-expense-${key}`, label, unit: "百万円",
    points: display.map((point, index) => ({ ...point, value: averages[item][index + 1] })),
  }));
  // 企業ページより1期早い比較基準期も含め、負の寄与を費用の正額に戻す。
  const comparisonExpenses = {
    sources,
    points: periodIds.slice(3).map((periodId, index) => {
      const cost = averages[0][index];
      const sga = averages[1][index];
      return { periodId, value: cost == null || sga == null ? null : -cost - sga };
    }),
  };
  return { series, movingAverageSeries, comparisonExpenses };
}

const sourcesOf = (records: readonly { source: SourceRef }[]) =>
  [...new Map(records.map(({ source }) => [source.url, source])).values()];

// 日立: 短信連結損益計算書の売上原価・販売費及び一般管理費（累計、百万円、取得日2026-12-30）。
// 売上収益−売上原価−販管費＝調整後営業利益と全14期で一致（照合のみ、逆算ではない）。
export const hitachiExpense = buildExpense(
  "hitachi",
  "連結損益計算書の累計額から単独四半期を算出。売上原価・販売費及び一般管理費の独立開示値で、費用は正の値で表示します。その他の収益・費用は調整後営業利益の後に反映されます。",
  sourcesOf(hitachiCumulativeRecords),
  [1748034, 3730503, 5355406, 7146629, 1571191, 3252750, 5005773, 6962527, 1596866, 3361562, 5266907, 7407252, 1899913, 3923051],
  [443908, 904084, 1337047, 1826271, 442608, 888493, 1350542, 1849237, 450443, 917801, 1409175, 1980254, 515386, 1047717],
);

// 富士通: 継続事業の売上原価・販売費及び一般管理費（累計、百万円、取得日2026-12-30）。
// fy2023-q1〜q3は継続事業の内訳が開示されていないため欠測（合算値から配分しない）。
export const fujitsuExpense = buildExpense(
  "fujitsu",
  "継続事業の連結損益計算書の累計額から単独四半期を算出。費用は正の値で表示します。2023年度Q1〜Q3は継続事業の内訳が開示されていないため、4期MAは2024年度Q4から表示します。",
  sourcesOf(fujitsuCumulativeRecords.filter(({ periodId }) => periodId >= "fy2023-q4")),
  [null, null, null, 2358996, 530590, 1061896, 1633223, 2382138, 500434, 1030261, 1598707, 2256104, 517255, 1078194],
  [null, null, null, 874767, 216064, 434700, 655129, 887146, 215558, 432428, 644199, 886714, 227551, 457652],
);
