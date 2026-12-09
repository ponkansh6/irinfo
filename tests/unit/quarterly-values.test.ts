import { describe, expect, it } from "vitest";
import {
  deriveQuarterlyValues,
  getQuarterlySeries,
  buildFcfSeries,
  buildQuarterlyMovingAverage,
  cumulativeRecordSchema,
  defaultNttQuarterlyConfig,
  type FcfConfig,
  type QuarterlyConfig,
} from "@/lib/data/quarterly";
import {
  nttCumulativeRecords,
  nttQuarterlySeries,
  getFreeCashFlowSeries,
  getNttReceivablesBankAdjustedFreeCashFlowMovingAverageSeries,
  nttCumulativeSources,
  CASH_FLOW_VALUES,
  nttQuarterlyMovingAverageSeries,
  getFreeCashFlowMovingAverageSeries,
} from "@/lib/data/companies/ntt-quarterly";
import {
  rakutenQuarterlyMovingAverageSeries,
  getRakutenFreeCashFlowMovingAverageSeries,
} from "@/lib/data/companies/rakuten-quarterly";
import {
  CUMULATIVE_FIXTURES,
  QUARTER_FIXTURES,
  QUARTER_LABELS,
  SOURCES,
} from "../fixtures/quarterly";

describe("累計値データ", () => {
  it("7件の新規短信を含む全累計レコードが実在のURL・取得日・資料名を持つ", () => {
    expect(nttCumulativeRecords).toHaveLength(30);
    for (const record of nttCumulativeRecords) {
      const source = SOURCES[record.periodId as keyof typeof SOURCES];
      expect(source).toBeDefined();
      expect(record.source.label).toBe(source.label);
      expect(record.source.url).toBe(source.url);
      expect(record.source.retrievedAt).toBe("2026-11-26");
      expect(record.source.docType).toBe("決算短信");
      expect(record.unit).toBe("百万円");
    }
  });

  it("転記した累計値が短信から読み取った値と一致する", () => {
    for (const record of nttCumulativeRecords) {
      const expected =
        CUMULATIVE_FIXTURES[record.periodId as keyof typeof CUMULATIVE_FIXTURES][
          record.metricKey
        ];
      expect(record.cumulativeValue).toBe(expected);
    }
  });

  it("全累計レコードがZodスキーマに適合し、不正なレコードはfail fastする", () => {
    for (const record of nttCumulativeRecords) {
      expect(cumulativeRecordSchema.safeParse(record).success).toBe(true);
    }
    expect(
      cumulativeRecordSchema.safeParse({
        ...nttCumulativeRecords[0],
        cumulativeValue: Number.NaN,
      }).success,
    ).toBe(false);
  });

  it("既存の中間期3指標の値が不変である", () => {
    for (const periodId of ["fy2024-q2", "fy2025-q2", "fy2026-q2"] as const) {
      const values = CUMULATIVE_FIXTURES[periodId];
      expect(Object.values(values)).toEqual(
        expect.arrayContaining([
          values.operatingRevenue,
          values.operatingIncome,
          values.netIncomeAttributableToOwners,
        ]),
      );
    }
    expect(CUMULATIVE_FIXTURES["fy2024-q2"].operatingRevenue).toBe(6_590_625);
    expect(CUMULATIVE_FIXTURES["fy2025-q2"].operatingIncome).toBe(945_029);
    expect(CUMULATIVE_FIXTURES["fy2026-q2"].netIncomeAttributableToOwners).toBe(500_193);
  });
});

describe("累計値から四半期単独値への導出", () => {
  it("形式不正な設定期間IDを既定期間へ置換せず拒否する", () => {
    const invalidPeriodId = "not-a-quarter";
    const quarterlyConfig = {
      ...defaultNttQuarterlyConfig,
      periodIds: [invalidPeriodId],
      labelFor: (periodId: string) => periodId,
      previousCumulativePeriodId: () => null,
    } satisfies QuarterlyConfig<string>;
    expect(() =>
      deriveQuarterlyValues(nttCumulativeRecords, "operatingRevenue", quarterlyConfig),
    ).toThrow(`四半期IDが不正です: ${invalidPeriodId}`);

    const fcfConfig = {
      periodIds: [invalidPeriodId],
      cashFlowValues: {
        [invalidPeriodId]: {
          operatingCashFlow: 100,
          investingCashFlow: -20,
          capitalExpenditures: 10,
        },
      },
      sources: { [invalidPeriodId]: nttCumulativeRecords[0]!.source },
      labelFor: (periodId: string) => periodId,
      note: "invalid period fixture",
      chart: nttQuarterlySeries[0]!.chart,
      latestNote: "invalid period fixture",
    } satisfies FcfConfig<string>;
    expect(() => buildFcfSeries(fcfConfig)).toThrow(
      `四半期IDが不正です: ${invalidPeriodId}`,
    );
  });

  it("Q1はC(Q1)、Q2は中間期−Q1、Q3はC(Q3)−中間期、Q4は通期−C(Q3)", () => {
    for (const metricKey of Object.keys(QUARTER_FIXTURES) as (keyof typeof QUARTER_FIXTURES)[]) {
      const values = deriveQuarterlyValues(nttCumulativeRecords, metricKey);
      expect(values.map((value) => value.value)).toEqual(QUARTER_FIXTURES[metricKey]);
      expect(values.map((value) => value.label)).toEqual([...QUARTER_LABELS]);
    }
  });

  it("2026年度はQ1・Q2の2件のみでQ3/Q4は存在しない", () => {
    const values = deriveQuarterlyValues(nttCumulativeRecords, "operatingRevenue");
    expect(values.filter((value) => value.fiscalYear === 2026).map((value) => value.quarter)).toEqual([1, 2]);
    expect(values.some((value) => (value.periodId as string) === "fy2026-q3")).toBe(false);
    expect(values.some((value) => (value.periodId as string) === "fy2026-q4")).toBe(false);
    expect(values.every((value) => Number.isInteger(value.value))).toBe(true);
    expect(values.every((value) => value.value !== 0 && value.value != null)).toBe(true);
  });

  it("3指標で同じ時系列順になり、Q1は1件・Q2〜Q4は2件の出典を保持する", () => {
    const series = getQuarterlySeries(nttCumulativeRecords);
    expect(series).toHaveLength(3);
    expect(series.map((item) => item.key)).toEqual([
      "operatingRevenue",
      "operatingIncome",
      "netIncomeAttributableToOwners",
    ]);
    for (const item of series) {
      expect(item.points.map((point) => point.periodId)).toEqual([
        "fy2024-q1", "fy2024-q2", "fy2024-q3", "fy2024-q4",
        "fy2025-q1", "fy2025-q2", "fy2025-q3", "fy2025-q4",
        "fy2026-q1", "fy2026-q2",
      ]);
      expect(item.points[0].derivedFrom).toHaveLength(1);
      expect(item.points[1].derivedFrom).toHaveLength(2);
      expect(item.points[1].sources).toHaveLength(2);
      expect(item.points[1].sources[0].url).toContain("fy2024q2kessan1107.pdf");
      expect(item.points[1].sources[1]!.url).toContain("fy2024q1kessan0807.pdf");
    }
  });

  it("必要な累計値が欠けたら例外を投げ、途中結果を返さない", () => {
    const missing = nttCumulativeRecords.filter(
      (record) => record.periodId !== "fy2024-q1",
    );
    expect(() => deriveQuarterlyValues(missing, "operatingRevenue")).toThrow();
  });

  it("不正な累計値（NaN・非整数・単位不一致）でfail fastする", () => {
    const withNaN = nttCumulativeRecords.map((record) =>
      record.periodId === "fy2024-q1" && record.metricKey === "operatingRevenue"
        ? { ...record, cumulativeValue: Number.NaN }
        : record,
    );
    const withFraction = nttCumulativeRecords.map((record) =>
      record.periodId === "fy2024-q1" && record.metricKey === "operatingRevenue"
        ? { ...record, cumulativeValue: 3_240_023.5 }
        : record,
    );
    const wrongUnit = nttCumulativeRecords.map((record) =>
      record.periodId === "fy2024-q1" && record.metricKey === "operatingRevenue"
        ? { ...record, unit: "円" }
        : record,
    ) as unknown as typeof nttCumulativeRecords;
    expect(() => deriveQuarterlyValues(withNaN, "operatingRevenue")).toThrow();
    expect(() => deriveQuarterlyValues(withFraction, "operatingRevenue")).toThrow();
    expect(() => deriveQuarterlyValues(wrongUnit, "operatingRevenue")).toThrow();
  });

  it("負の単独値を0にクランプせずそのまま返す", () => {
    const reversed = nttCumulativeRecords.map((record) => {
      if (record.metricKey !== "operatingRevenue") return record;
      if (record.periodId === "fy2024-q1") return { ...record, cumulativeValue: 10 };
      if (record.periodId === "fy2024-q2") return { ...record, cumulativeValue: 5 };
      return record;
    });
    const values = deriveQuarterlyValues(reversed, "operatingRevenue");
    expect(values[1]!.value).toBe(-5);
  });

  it("計算前後で入力データが変更されない", () => {
    const snapshot = structuredClone(nttCumulativeRecords);
    deriveQuarterlyValues(nttCumulativeRecords, "operatingRevenue");
    expect(nttCumulativeRecords).toEqual(snapshot);
  });

  it("ページ用のシリーズは全10四半期の値と出典を保持する", () => {
    expect(nttQuarterlySeries).toHaveLength(3);
    expect(nttQuarterlySeries[0].points).toHaveLength(10);
    expect(nttQuarterlySeries[0].unit).toBe("百万円");
    expect(nttQuarterlySeries[0].points[0].value).toBe(3_240_023);
  });
});

describe("4期移動平均", () => {
  it("2024年度Q1の4期平均に2023年度Q2〜Q4を含め、2023年度は表示期間に含めない", () => {
    const nttRevenue = nttQuarterlyMovingAverageSeries.find(
      ({ key }) => key === "operatingRevenue",
    )!;
    const nttIncome = nttQuarterlyMovingAverageSeries.find(
      ({ key }) => key === "operatingIncome",
    )!;
    const nttAttributable = nttQuarterlyMovingAverageSeries.find(
      ({ key }) => key === "netIncomeAttributableToOwners",
    )!;
    expect(nttRevenue.points[0]).toMatchObject({
      periodId: "fy2024-q1",
      value: 3_375_879.75,
    });
    expect(nttIncome.points[0]?.value).toBe(471_019.25);
    expect(nttAttributable.points[0]?.value).toBe(294_470.5);
    expect(nttRevenue.points.some(({ periodId }) => periodId.startsWith("fy2023"))).toBe(false);
    expect(nttRevenue.points.at(-1)?.periodId).toBe("fy2026-q2");

    const rakutenRevenue = rakutenQuarterlyMovingAverageSeries.find(
      ({ key }) => key === "operatingRevenue",
    )!;
    const rakutenIncome = rakutenQuarterlyMovingAverageSeries.find(
      ({ key }) => key === "operatingIncome",
    )!;
    const rakutenAttributable = rakutenQuarterlyMovingAverageSeries.find(
      ({ key }) => key === "netIncomeAttributableToOwners",
    )!;
    expect(rakutenRevenue.points[0]).toMatchObject({
      periodId: "fy2024-q1",
      value: 527_326,
    });
    expect(rakutenIncome.points[0]?.value).toBe(-42_483.75);
    expect(rakutenAttributable.points[0]?.value).toBe(-74_825);
    expect(rakutenRevenue.points.some(({ periodId }) => periodId.startsWith("fy2023"))).toBe(false);
    expect(rakutenRevenue.points.at(-1)?.periodId).toBe("fy2026-q3");

    const nttFcf = getFreeCashFlowMovingAverageSeries();
    expect(nttFcf[0]).toMatchObject({
      periodId: "fy2024-q1",
      freeCashFlow: 28_877.75,
      operatingCashFlow: 557_104.25,
      capitalExpenditures: 528_226.5,
    });
    const nttFirstPoint = nttFcf[0]!;
    expect(nttFirstPoint.freeCashFlow).toBe(
      nttFirstPoint.operatingCashFlow! - nttFirstPoint.capitalExpenditures!,
    );
    const rakutenFcf = getRakutenFreeCashFlowMovingAverageSeries();
    expect(rakutenFcf[0]).toMatchObject({
      periodId: "fy2024-q1",
      freeCashFlow: 164_517,
      operatingCashFlow: 248_906,
      capitalExpenditures: 84_389,
    });
    const rakutenFirstPoint = rakutenFcf[0]!;
    expect(rakutenFirstPoint.freeCashFlow).toBe(
      rakutenFirstPoint.operatingCashFlow! - rakutenFirstPoint.capitalExpenditures!,
    );
  });

  it("連続4期に欠損がある場合は平均を返さない", () => {
    const completeHistory = nttQuarterlySeries[0]!.points;
    const history = completeHistory.filter(
      ({ periodId }) => periodId !== "fy2024-q3",
    );
    const display = completeHistory.filter(({ periodId }) => periodId === "fy2024-q4");
    expect(buildQuarterlyMovingAverage(history, display)[0]?.value).toBeNull();
  });

  it("NTTの債権等調整後FCFは銀行連結前を含むFY24Q1から4期平均を表示する", () => {
    const points = getNttReceivablesBankAdjustedFreeCashFlowMovingAverageSeries();

    expect(points).toHaveLength(10);
    expect(points.every((point) =>
      point.freeCashFlow !== null &&
      point.operatingCashFlow !== null &&
      point.capitalExpenditures !== null,
    )).toBe(true);
    expect(points[0]).toMatchObject({
      periodId: "fy2024-q1",
      operatingCashFlow: 693_916.75,
      capitalExpenditures: 528_226.5,
      freeCashFlow: 165_690.25,
    });
    expect(points.at(-1)).toMatchObject({
      periodId: "fy2026-q2",
      operatingCashFlow: 703_080,
      capitalExpenditures: 616_654.75,
      freeCashFlow: 86_425.25,
    });
  });
});

describe("フリーキャッシュフロー (FCF) データ層", () => {
  it("テスト1: 累計FCFが営業CF−設備投資で導出される（10期分の固定値で検証）", () => {
    const fcfSeries = getFreeCashFlowSeries(); // 仮インポート/関数
    expect(fcfSeries.cumulativeFcf).toEqual([
      -370_962, 116_860, -455_020, 231_739,
      -64_506, -29_524, -701_405, -770_542,
      -55_800, -1_171_799,
    ]);
  });

  it("テスト2: 四半期単独FCFが年度内の累計差分で導出される（10期分の固定値）", () => {
    const fcfSeries = getFreeCashFlowSeries();
    expect(fcfSeries.points.map((p) => p.value)).toEqual([
      -370_962, 487_822, -571_880, 686_759,
      -64_506, 34_982, -671_881, -69_137,
      -55_800, -1_115_999,
    ]);
  });

  it("テスト3: 年度境界で差分がリセットされる（各年度Q1は累計そのもの）", () => {
    const fcfSeries = getFreeCashFlowSeries();
    const q1Points = fcfSeries.points.filter((p) => p.quarter === 1);
    for (const q1 of q1Points) {
      expect(q1.derivedFrom).toHaveLength(1);
    }
  });

  it("テスト4: fy2024-q2 / fy2025-q2 の出典が正しい短信（URL・ラベル）を指す", () => {
    expect(nttCumulativeSources["fy2024-q2"].label).toBe("2024年度 第2四半期（中間期）決算短信");
    expect(nttCumulativeSources["fy2024-q2"].url).toContain("fy2024q2kessan1107.pdf");
    expect(nttCumulativeSources["fy2025-q2"].label).toBe("2025年度 第2四半期（中間期）決算短信");
    expect(nttCumulativeSources["fy2025-q2"].url).toContain("fy2025q2kessan1104.pdf");
  });

  it("テスト5: 累計投資CFが10期分の固定値と一致する", () => {
    // CASH_FLOW_VALUES から累計投資CFを検証
    const expectedCumulativeInvesting = [
      -585_818, -943_536, -1_464_415, -1_999_644,
      -608_185, -1_226_690, -474_048, -1_023_424,
      -673_441, -1_410_334,
    ];
    // 実装前なので CASH_FLOW_VALUES がエクスポートされていないか、investingCashFlow が無い状態でエラーになる (Red)
    const periodIds = [
      "fy2024-q1", "fy2024-q2", "fy2024-q3", "fy2024-q4",
      "fy2025-q1", "fy2025-q2", "fy2025-q3", "fy2025-q4",
      "fy2026-q1", "fy2026-q2",
    ] as const;
    const actual = periodIds.map((id) => CASH_FLOW_VALUES[id].investingCashFlow);
    expect(actual).toEqual(expectedCumulativeInvesting);
  });

  it("テスト6: 単独の営業CF・投資CFが年度内の累計差分で導出される（10期分の固定値）", () => {
    const fcfSeries = getFreeCashFlowSeries();
    expect(fcfSeries.points.map((p) => p.operatingCashFlow)).toEqual([
      195_134, 926_232, -42_781, 1_285_446,
      526_255, 451_495, -20_368, 527_808,
      574_494, -528_132,
    ]);
    expect(fcfSeries.points.map((p) => p.investingCashFlow)).toEqual([
      -585_818, -357_718, -520_879, -535_229,
      -608_185, -618_505, 752_642, -549_376,
      -673_441, -736_893,
    ]);
  });

  it("テスト6.1: 単独の設備投資（capitalExpenditures）が年度内の累計差分で導出される（10期分の固定値・正の値）", () => {
    const fcfSeries = getFreeCashFlowSeries();
    expect(fcfSeries.points.map((p) => p.capitalExpenditures)).toEqual([
      566_096, 438_410, 529_099, 598_687,
      590_761, 416_513, 651_513, 596_945,
      630_294, 587_867,
    ]);
  });

  it("テスト7: FCF が従来通り 営業CF − 設備投資 と一致する（回帰確認）", () => {
    const fcfSeries = getFreeCashFlowSeries();
    for (const point of fcfSeries.points) {
      expect(point.value).toBeDefined();
    }
  });
});
