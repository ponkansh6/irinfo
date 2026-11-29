import { describe, expect, it } from "vitest";
import { getQuarterlySeries } from "@/lib/data/quarterly";
import { nttCumulativeRecords } from "@/lib/data/companies/ntt-quarterly";
import {
  rakutenCumulativeRecords,
  rakutenQuarterPeriodIds,
  rakutenQuarterlySeries,
} from "@/lib/data/companies/rakuten-quarterly";

const PERIOD_IDS = [
  "fy2024-q1", "fy2024-q2", "fy2024-q3", "fy2024-q4",
  "fy2025-q1", "fy2025-q2", "fy2025-q3", "fy2025-q4",
  "fy2026-q1", "fy2026-q2", "fy2026-q3",
] as const;

const CUMULATIVE: Record<string, [number, number, number]> = {
  "fy2024-q1": [513_624, -33_272, -42_394],
  "fy2024-q2": [1_050_908, -51_603, -75_962],
  "fy2024-q3": [1_617_621, -51_066, -150_358],
  "fy2024-q4": [2_279_233, 52_975, -162_442],
  "fy2025-q1": [562_704, -15_444, -73_471],
  "fy2025-q2": [1_159_073, -6_610, -124_435],
  "fy2025-q3": [1_787_635, 1_346, -151_294],
  "fy2025-q4": [2_496_575, 14_382, -177_886],
  "fy2026-q1": [643_583, 30_394, -18_648],
  "fy2026-q2": [1_309_052, 50_440, -10_941],
  "fy2026-q3": [2_006_118, 89_924, -73_638],
};

describe("rakutenCumulativeRecords", () => {
  it("11期間×3指標の累計値が各期短信の値と一致する", () => {
    expect(rakutenQuarterPeriodIds).toEqual(PERIOD_IDS);
    expect(rakutenCumulativeRecords).toHaveLength(33);
    for (const periodId of PERIOD_IDS) {
      const records = rakutenCumulativeRecords.filter((r) => r.periodId === periodId);
      expect(records.map((r) => [r.metricKey, r.cumulativeValue])).toEqual([
        ["operatingRevenue", CUMULATIVE[periodId][0]],
        ["operatingIncome", CUMULATIVE[periodId][1]],
        ["netIncomeAttributableToOwners", CUMULATIVE[periodId][2]],
      ]);
      for (const record of records) {
        expect(record.unit).toBe("百万円");
        expect(record.source.retrievedAt).toBe("2026-11-29");
        expect(record.source.docType).toBe("決算短信");
      }
    }
  });

  it("出典URLは期間コードに対応する公式短信URLで一意", () => {
    const urls = new Map<string, string>();
    for (const record of rakutenCumulativeRecords) {
      const existing = urls.get(record.periodId);
      if (existing) {
        expect(record.source.url).toBe(existing);
      } else {
        urls.set(record.periodId, record.source.url);
      }
    }
    expect([...urls.entries()]).toEqual([
      ["fy2024-q1", "https://corp.rakuten.co.jp/investors/assets/doc/documents/24Q1tanshin_J.pdf"],
      ["fy2024-q2", "https://corp.rakuten.co.jp/investors/assets/doc/documents/24Q2tanshin_J.pdf"],
      ["fy2024-q3", "https://corp.rakuten.co.jp/investors/assets/doc/documents/24Q3tanshin_J.pdf"],
      ["fy2024-q4", "https://corp.rakuten.co.jp/investors/assets/doc/documents/24Q4tanshin_J.pdf"],
      ["fy2025-q1", "https://corp.rakuten.co.jp/investors/assets/doc/documents/25Q1tanshin_J.pdf"],
      ["fy2025-q2", "https://corp.rakuten.co.jp/investors/assets/doc/documents/25Q2tanshin_J.pdf"],
      ["fy2025-q3", "https://corp.rakuten.co.jp/investors/assets/doc/documents/25Q3tanshin_J.pdf"],
      ["fy2025-q4", "https://corp.rakuten.co.jp/investors/assets/doc/documents/25Q4tanshin_J.pdf"],
      ["fy2026-q1", "https://corp.rakuten.co.jp/investors/assets/doc/documents/26Q1tanshin_J.pdf"],
      ["fy2026-q2", "https://corp.rakuten.co.jp/investors/assets/doc/documents/26Q2tanshin_J.pdf"],
      ["fy2026-q3", "https://corp.rakuten.co.jp/investors/assets/doc/documents/26Q3tanshin_J.pdf"],
    ]);
  });
});

describe("rakutenQuarterlySeries", () => {
  it("3指標とも11点で、ラベルは楽天の指標名と12月期表記", () => {
    expect(rakutenQuarterlySeries.map((s) => s.label)).toEqual([
      "売上収益",
      "営業利益",
      "親会社の所有者に帰属する四半期利益",
    ]);
    for (const series of rakutenQuarterlySeries) {
      expect(series.points).toHaveLength(11);
      expect(series.points.map((p) => p.periodId)).toEqual(PERIOD_IDS);
      expect(series.points.map((p) => p.label)).toEqual([
        "2024年12月期Q1", "2024年12月期Q2", "2024年12月期Q3", "2024年12月期Q4",
        "2025年12月期Q1", "2025年12月期Q2", "2025年12月期Q3", "2025年12月期Q4",
        "2026年12月期Q1", "2026年12月期Q2", "2026年12月期Q3",
      ]);
      expect(series.unit).toBe("百万円");
    }
  });

  it("単独値は累計差で算出され、Q1は累計値そのもの", () => {
    const [revenue, operatingIncome, netIncome] = rakutenQuarterlySeries;
    expect(revenue!.points.map((p) => p.value)).toEqual([
      513_624, 537_284, 566_713, 661_612,
      562_704, 596_369, 628_562, 708_940,
      643_583, 665_469, 697_066,
    ]);
    expect(operatingIncome!.points.map((p) => p.value)).toEqual([
      -33_272, -18_331, 537, 104_041,
      -15_444, 8_834, 7_956, 13_036,
      30_394, 20_046, 39_484,
    ]);
    expect(netIncome!.points.map((p) => p.value)).toEqual([
      -42_394, -33_568, -74_396, -12_084,
      -73_471, -50_964, -26_859, -26_592,
      -18_648, 7_707, -62_697,
    ]);
  });

  it("各系列の出典は11件の短信で一意", () => {
    for (const series of rakutenQuarterlySeries) {
      expect(series.sources).toHaveLength(11);
      expect(new Set(series.sources.map((s) => s.url)).size).toBe(11);
    }
  });
});

describe("getQuarterlySeries のNTTデフォルトは不変", () => {
  it("引数なしではNTTの10点・従来ラベルを返す", () => {
    const series = getQuarterlySeries(nttCumulativeRecords);
    expect(series.map((s) => s.label)).toEqual([
      "営業収益",
      "営業利益",
      "当社に帰属する四半期利益",
    ]);
    for (const s of series) {
      expect(s.points).toHaveLength(10);
      expect(s.points[0]?.label).toBe("2024年度Q1");
      expect(s.points[9]?.label).toBe("2026年度Q2");
    }
  });
});
