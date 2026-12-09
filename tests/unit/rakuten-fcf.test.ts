import { describe, expect, it } from "vitest";
import {
  RAKUTEN_CASH_FLOW_VALUES,
  getRakutenFreeCashFlowSeries,
  getRakutenFreeCashFlowMovingAverageSeries,
  getRakutenFinancialAdjustedFreeCashFlowMovingAverageSeries,
  getRakutenReceivablesFinancialAdjustedFreeCashFlowMovingAverageSeries,
} from "@/lib/data/companies/rakuten-quarterly";

const PERIOD_IDS = [
  "fy2024-q1", "fy2024-q2", "fy2024-q3", "fy2024-q4",
  "fy2025-q1", "fy2025-q2", "fy2025-q3", "fy2025-q4",
  "fy2026-q1", "fy2026-q2", "fy2026-q3",
] as const;

// [営業CF, 投資CF, 有形固定資産の取得, 無形資産の取得]（累計、百万円）
const CUMULATIVE: Record<string, [number, number, number, number]> = {
  "fy2024-q1": [148_871, -185_974, 38_684, 48_906],
  "fy2024-q2": [665_677, -401_218, 59_507, 91_091],
  "fy2024-q3": [819_503, -766_953, 68_773, 128_229],
  "fy2024-q4": [1_190_882, -921_724, 83_952, 159_285],
  "fy2025-q1": [-737_720, -283_210, 21_500, 33_362],
  "fy2025-q2": [-133_960, -454_975, 38_282, 75_450],
  "fy2025-q3": [-81_241, -651_788, 51_067, 105_973],
  "fy2025-q4": [424_093, -779_809, 65_669, 140_299],
  "fy2026-q1": [-487_063, -223_615, 26_923, 44_226],
  "fy2026-q2": [-301_671, -82_825, 59_869, 84_895],
  "fy2026-q3": [224_126, -283_973, 115_570, 118_635],
};

describe("RAKUTEN_CASH_FLOW_VALUES", () => {
  it("11期間の累計CFが各期短信の値と一致し、設備投資は有形+無形", () => {
    for (const periodId of PERIOD_IDS) {
      const values = RAKUTEN_CASH_FLOW_VALUES[periodId];
      const [op, inv, tangible, intangible] = CUMULATIVE[periodId];
      expect(values.operatingCashFlow).toBe(op);
      expect(values.investingCashFlow).toBe(inv);
      expect(values.tangibleAssetAcquisitions).toBe(tangible);
      expect(values.intangibleAssetAcquisitions).toBe(intangible);
      expect(values.capitalExpenditures).toBe(tangible + intangible);
    }
  });
});

describe("getRakutenFreeCashFlowSeries", () => {
  const series = getRakutenFreeCashFlowSeries();

  it("11点・固定順で、ラベルと注記が楽天表記", () => {
    expect(series.key).toBe("freeCashFlow");
    expect(series.label).toBe("フリーキャッシュフロー");
    expect(series.unit).toBe("百万円");
    expect(series.points.map((p) => p.periodId)).toEqual(PERIOD_IDS);
    expect(series.points.map((p) => p.label)).toEqual([
      "2024年12月期Q1", "2024年12月期Q2", "2024年12月期Q3", "2024年12月期Q4",
      "2025年12月期Q1", "2025年12月期Q2", "2025年12月期Q3", "2025年12月期Q4",
      "2026年12月期Q1", "2026年12月期Q2", "2026年12月期Q3",
    ]);
    expect(series.note).toBe("営業活動によるCF − 設備投資（有形固定資産の取得＋無形資産の取得）");
    expect(series.sources).toHaveLength(11);
  });

  it("累計FCFは営業CF−設備投資で、短信から検算できる", () => {
    expect(series.cumulativeFcf).toEqual([
      61_281, 515_079, 622_501, 947_645,
      -792_582, -247_692, -238_281, 218_125,
      -558_212, -446_435, -10_079,
    ]);
  });

  it("単独値は年度内の累計差で、FCF=営業CF−設備投資が各点で成立する", () => {
    expect(series.points.map((p) => p.value)).toEqual([
      61_281, 453_798, 107_422, 325_144,
      -792_582, 544_890, 9_411, 456_406,
      -558_212, 111_777, 436_356,
    ]);
    expect(series.points.map((p) => p.operatingCashFlow)).toEqual([
      148_871, 516_806, 153_826, 371_379,
      -737_720, 603_760, 52_719, 505_334,
      -487_063, 185_392, 525_797,
    ]);
    expect(series.points.map((p) => p.investingCashFlow)).toEqual([
      -185_974, -215_244, -365_735, -154_771,
      -283_210, -171_765, -196_813, -128_021,
      -223_615, 140_790, -201_148,
    ]);
    expect(series.points.map((p) => p.capitalExpenditures)).toEqual([
      87_590, 63_008, 46_404, 46_235,
      54_862, 58_870, 43_308, 48_928,
      71_149, 73_615, 89_441,
    ]);
    for (const point of series.points) {
      expect(point.value).toBe(point.operatingCashFlow - point.capitalExpenditures);
    }
  });
});

describe("getRakutenFinancialAdjustedFreeCashFlowMovingAverageSeries", () => {
  const adjustedSeries = getRakutenFinancialAdjustedFreeCashFlowMovingAverageSeries();
  const consolidatedSeries = getRakutenFreeCashFlowMovingAverageSeries();

  it("2024年Q1〜2026年Q3の11点を固定順で返し、先頭と末尾の調整値が一致する", () => {
    expect(adjustedSeries).toHaveLength(11);
    expect(adjustedSeries.map((point) => point.periodId)).toEqual(PERIOD_IDS);
    expect(adjustedSeries[0]).toMatchObject({
      operatingCashFlow: 44_565.75,
      capitalExpenditures: 84_389,
      freeCashFlow: -39_823.25,
    });
    expect(adjustedSeries.at(-1)).toMatchObject({
      operatingCashFlow: 122_389.5,
      capitalExpenditures: 70_783.25,
      freeCashFlow: 51_606.25,
    });
  });

  it("調整後もFCFを営業CF−設備投資で算出し、連結平均を変更しない", () => {
    for (const [index, point] of adjustedSeries.entries()) {
      expect(point.operatingCashFlow).not.toBeNull();
      expect(point.capitalExpenditures).not.toBeNull();
      expect(point.freeCashFlow).toBe(
        point.operatingCashFlow! - point.capitalExpenditures!,
      );
      expect(point.capitalExpenditures).toBe(
        consolidatedSeries[index]?.capitalExpenditures,
      );
    }
    expect(consolidatedSeries[0]).toMatchObject({
      operatingCashFlow: 248_906,
      capitalExpenditures: 84_389,
      freeCashFlow: 164_517,
    });
    expect(consolidatedSeries.at(-1)).toMatchObject({
      operatingCashFlow: 182_365,
      capitalExpenditures: 70_783.25,
      freeCashFlow: 111_581.75,
    });
  });
});

describe("getRakutenReceivablesFinancialAdjustedFreeCashFlowMovingAverageSeries", () => {
  const adjustedSeries =
    getRakutenReceivablesFinancialAdjustedFreeCashFlowMovingAverageSeries();
  const financialAdjustedSeries =
    getRakutenFinancialAdjustedFreeCashFlowMovingAverageSeries();

  it("営業債権を金融6項目と合わせて控除し、FY24Q1からFY26Q3まで表示する", () => {
    expect(adjustedSeries).toHaveLength(11);
    expect(adjustedSeries.map((point) => point.periodId)).toEqual(PERIOD_IDS);
    expect(adjustedSeries[0]).toMatchObject({
      operatingCashFlow: 44_567.75,
      capitalExpenditures: 84_389,
      freeCashFlow: -39_821.25,
    });
    expect(adjustedSeries.at(-1)).toMatchObject({
      operatingCashFlow: 132_124.25,
      capitalExpenditures: 70_783.25,
      freeCashFlow: 61_341,
    });
    for (const [index, point] of adjustedSeries.entries()) {
      expect(point.capitalExpenditures).toBe(
        financialAdjustedSeries[index]?.capitalExpenditures,
      );
      expect(point.freeCashFlow).toBe(
        point.operatingCashFlow! - point.capitalExpenditures!,
      );
    }
  });
});
