import { expect, it } from "vitest";
import { companyPageEntries } from "@/lib/data/companies/company-registry";

const entry = (slug: string) => companyPageEntries.find((item) => item.slug === slug)!;
const point = (slug: string, key: string, periodId: string) =>
  entry(slug).earnings.earningsAdjustmentQuarterlySeries
    ?.find((item) => item.key === key)?.points.find((item) => item.periodId === periodId)?.value;
const maPoint = (slug: string, key: string, periodId: string) =>
  entry(slug).earnings.earningsAdjustmentQuarterlyMovingAverageSeries
    ?.find((item) => item.key === key)?.points.find((item) => item.periodId === periodId)?.value;

it("3社の純金融費用・法人税等は累計差分で単独化される", () => {
  // 富士通 fy2026-q2単独: 金融純額累計7,233−5,316、税累計-33,869−(-18,725)
  expect(point("fujitsu", "earnings-adjustment-finance-net", "fy2026-q2")).toBe(1917);
  expect(point("fujitsu", "earnings-adjustment-income-tax", "fy2026-q2")).toBe(-15144);
  // NEC fy2023-q4の税戻入は履歴として保持され、fy2024-q4の4期MAに効く
  expect(maPoint("nec", "earnings-adjustment-income-tax", "fy2024-q4")).toBeCloseTo(-55107 / 4);
  // 日立は受取・支払利息を含む純額（fy2026-q2単独 2,848−9,055）
  expect(point("hitachi", "earnings-adjustment-finance-net", "fy2026-q2")).toBe(-6207);
});

it("富士通の金融・税4期MAは欠測履歴を飛ばさずfy2024-q4から", () => {
  expect(maPoint("fujitsu", "earnings-adjustment-finance-net", "fy2024-q1")).toBeNull();
  expect(maPoint("fujitsu", "earnings-adjustment-finance-net", "fy2024-q3")).toBeNull();
  expect(maPoint("fujitsu", "earnings-adjustment-finance-net", "fy2024-q4")).toBeCloseTo(108 / 4);
});
