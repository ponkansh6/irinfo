import { buildSegmentComposition } from "@/lib/data/segment-composition";
import { nttSegmentComposition } from "@/lib/data/companies/ntt-segments";

const view = buildSegmentComposition(nttSegmentComposition);
const orderedPair: typeof view.periods = [view.periods[0], view.periods[1]];

// @ts-expect-error セグメント比較viewは前年同期・今期の2期間tupleを要求する
const missingCurrentPeriod: typeof view.periods = [view.periods[0]];
// @ts-expect-error セグメント比較viewは余分な期間を受け付けない
const extraPeriod: typeof view.periods = [view.periods[0], view.periods[1], view.periods[1]];

const missingInputPeriod = {
  unit: "百万円",
  periods: [nttSegmentComposition.periods[0]] as const,
};
// @ts-expect-error builder入力も前年同期・今期の2期間tupleを要求する
buildSegmentComposition(missingInputPeriod);

void [orderedPair, missingCurrentPeriod, extraPeriod, missingInputPeriod];
