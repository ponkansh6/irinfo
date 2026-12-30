import { expect, it } from "vitest";
import {
  selectMajorSegmentSeries,
  selectSegmentKeysAtLeastTenPercent,
} from "@/lib/data/segment-quarterly-selection";

it("売上高10%以上の区分だけを順序維持で選ぶ", () => {
  const segments = [
    { key: "a", revenue: 9999 },
    { key: "b", revenue: 10000 },
    { key: "c", revenue: 10001 },
    { key: "other", revenue: 50000 },
  ];
  expect(selectSegmentKeysAtLeastTenPercent(segments, 100000)).toEqual(["b", "c", "other"]);
  // 分母0・非有限では選ばない。
  expect(selectSegmentKeysAtLeastTenPercent(segments, 0)).toEqual([]);
  expect(selectSegmentKeysAtLeastTenPercent(segments, Number.NaN)).toEqual([]);
  expect(selectSegmentKeysAtLeastTenPercent(segments, Number.POSITIVE_INFINITY)).toEqual([]);
  expect(selectSegmentKeysAtLeastTenPercent(segments, -100000)).toEqual([]);
});

const series = (key: string, values: (number | null)[]) => ({
  key,
  label: key,
  points: values.map((value, i) => ({ periodId: `fy2026-q${i + 1}`, value })),
});

it("構成キー対応で単独・MAを同じ順に抽出する", () => {
  const composition = {
    periodId: "fy2026-q2",
    segments: [
      { key: "industry", revenue: 30000 },
      { key: "other", revenue: 5000 },
      { key: "digital", revenue: 40000 },
    ],
    totals: { revenue: 100000 },
  };
  const standalone = [series("x-segment-digital", [1]), series("x-segment-other", [2]), series("x-segment-connective", [-3])];
  const moving = [series("x-segment-other", [2]), series("x-segment-connective", [null]), series("x-segment-digital", [1])];
  const result = selectMajorSegmentSeries({
    slug: "x",
    composition,
    keyMap: { industry: "connective", digital: "digital", other: "other" },
    standalone,
    movingAverage: moving,
  });
  // 負の利益でも対象。資料順（構成順）を保つ。
  expect(result.standalone.map((s) => s.key)).toEqual(["x-segment-connective", "x-segment-digital"]);
  expect(result.movingAverage.map((s) => s.key)).toEqual(["x-segment-connective", "x-segment-digital"]);
});

it("対象の原系列が欠けたら会社・期・キーを含む診断を出す", () => {
  expect(() =>
    selectMajorSegmentSeries({
      slug: "hitachi",
      composition: { periodId: "fy2026-q2", segments: [{ key: "industry", revenue: 30000 }], totals: { revenue: 100000 } },
      keyMap: { industry: "connective" },
      standalone: [series("hitachi-segment-digital", [1])],
      movingAverage: [series("hitachi-segment-connective", [1])],
    }),
  ).toThrow(/hitachi.*fy2026-q2.*connective/);
});

it("全件10%未満なら空を返す", () => {
  const result = selectMajorSegmentSeries({
    slug: "x",
    composition: { periodId: "fy2026-q2", segments: [{ key: "a", revenue: 9000 }], totals: { revenue: 100000 } },
    keyMap: { a: "a" },
    standalone: [series("x-segment-a", [1])],
    movingAverage: [series("x-segment-a", [1])],
  });
  expect(result.standalone).toEqual([]);
  expect(result.movingAverage).toEqual([]);
});

it("前期と当期で比率が変わっても当期だけで判定する", () => {
  const prior = [{ key: "a", revenue: 9000 }, { key: "b", revenue: 10000 }];
  const current = [{ key: "a", revenue: 10000 }, { key: "b", revenue: 9000 }];
  expect(selectSegmentKeysAtLeastTenPercent(prior, 100000)).toEqual(["b"]);
  expect(selectSegmentKeysAtLeastTenPercent(current, 100000)).toEqual(["a"]);
});

it("重複キーと全点nullでも選択結果を壊さない", () => {
  const result = selectMajorSegmentSeries({
    slug: "x",
    composition: {
      periodId: "fy2026-q2",
      segments: [{ key: "a", revenue: 20000 }, { key: "a", revenue: 20000 }],
      totals: { revenue: 100000 },
    },
    keyMap: { a: "a" },
    standalone: [series("x-segment-a", [null, null])],
    movingAverage: [series("x-segment-a", [null, null])],
  });
  expect(result.standalone.map((s) => s.key)).toEqual(["x-segment-a", "x-segment-a"]);
  expect(result.movingAverage[0].points.every((point) => point.value === null)).toBe(true);
});
