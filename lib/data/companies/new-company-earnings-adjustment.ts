import type { QuarterlyEarningsAdjustmentRecord } from "@/lib/data/quarterly";
import type { SourceRef } from "@/lib/data/schema";
import { buildEarningsAdjustmentQuarterlyData } from "./earnings-adjustment-quarterly";
import { fujitsuCumulativeRecords } from "./fujitsu-quarterly";
import { hitachiCumulativeRecords } from "./hitachi-quarterly";
import { necCumulativeRecords } from "./nec-quarterly";

const periodIds = [
  "fy2023-q1", "fy2023-q2", "fy2023-q3", "fy2023-q4",
  "fy2024-q1", "fy2024-q2", "fy2024-q3", "fy2024-q4",
  "fy2025-q1", "fy2025-q2", "fy2025-q3", "fy2025-q4",
  "fy2026-q1", "fy2026-q2",
] as const;
const displayPeriodIds = periodIds.slice(4);
const labelFor = (periodId: string) => {
  const [year, quarter] = periodId.replace("fy", "").split("-q");
  return `${year}年度 Q${quarter}`;
};

function records(
  cumulative: readonly { source: SourceRef; periodId: string }[],
  financeNet: readonly (number | null)[],
  incomeTax: readonly (number | null)[],
): QuarterlyEarningsAdjustmentRecord[] {
  const sourceByPeriod = new Map(cumulative.map(({ periodId, source }) => [periodId, source]));
  return periodIds.flatMap((periodId, index) => {
    const finance = financeNet[index];
    const tax = incomeTax[index];
    if (finance === null || finance === undefined || tax === null || tax === undefined) return [];
    return [{ periodId, cumulativeFinanceNet: finance, cumulativeIncomeTax: tax, source: sourceByPeriod.get(periodId)! }];
  });
}

const build = (input: QuarterlyEarningsAdjustmentRecord[]) =>
  buildEarningsAdjustmentQuarterlyData({
    records: input,
    displayPeriodIds: [...displayPeriodIds],
    labelFor,
    latestNote: "2026年度はQ2まで公表済み",
  });

// 日立: 短信は金融収益・金融費用と受取利息・支払利息を別掲するため、他社と揃えて利息込みの純額を使う
// （金融収益＋受取利息−金融費用−支払利息、累計・百万円、取得日2026-12-30）。
export const hitachiEarningsAdjustment = build(records(
  hitachiCumulativeRecords,
  [-18653, -15449, 9410, -24768, 15468, 15481, -38217, 26165, 67199, 95003, 103578, 97000, 9055, 2848],
  [-33813, -89718, -165603, -199053, -65623, -123948, -188721, -305868, -71627, -186611, -348562, -421678, -91963, -184635],
));

// NEC: 金融収益−金融費用、法人所得税費用（累計・百万円、取得日2026-12-30）。
export const necEarningsAdjustment = build(records(
  necCumulativeRecords,
  [4062, 1620, -5840, -8268, 1918, -6158, -400, -6623, -4358, -4731, 29792, 34781, -2457, -4326],
  [-4367, -14186, -25412, -20259, -2716, -11829, -38200, -55107, -12647, -41820, -72756, -124851, -6552, -24538],
));

// 富士通: 継続事業の金融収益−金融費用、法人所得税費用（累計・百万円、取得日2026-12-30）。
// fy2023-q1〜q3は継続事業の内訳が開示されていないため欠測。fy2023-q4は税戻入で正値。
export const fujitsuEarningsAdjustment = build(records(
  fujitsuCumulativeRecords,
  [null, null, null, 5140, 3158, 320, 4646, 108, 1464, 4302, 6251, 10389, 5316, 7233],
  [null, null, null, 92537, -4879, -10692, -29126, -63870, -8894, -35639, -63366, -100737, -18725, -33869],
));
