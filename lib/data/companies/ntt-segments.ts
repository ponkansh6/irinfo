import { nttKessanSource } from "./ntt";
import { segmentCompositionSchema, buildSegmentComposition } from "../segment-composition";

export const nttSegmentComposition = segmentCompositionSchema.parse({
  unit: "百万円",
  periods: [
    {
      periodId: "fy2025-q2",
      periodLabel: "2025年度 第2四半期（中間期累計）",
      segments: [
        { key: "ict", label: "総合ICT", revenue: 2_892_807, operatingIncome: 474_722 },
        { key: "global", label: "グローバル・ソリューション", revenue: 2_247_733, operatingIncome: 268_977 },
        { key: "regional", label: "地域通信", revenue: 1_210_530, operatingIncome: 187_540 },
        { key: "other", label: "その他", revenue: 421_643, operatingIncome: 34_911 },
      ],
      totals: {
        revenue: 6_772_713,
        segmentProfit: 966_150,
        elimination: -21_121,
        operatingIncome: 945_029,
      },
      source: nttKessanSource,
      note: "2026年度第2四半期決算短信の前年同期比較値",
    },
    {
      periodId: "fy2026-q2",
      periodLabel: "2026年度 第2四半期（中間期累計）",
      segments: [
        { key: "ict", label: "総合ICT", revenue: 3_131_242, operatingIncome: 482_052 },
        { key: "global", label: "グローバル・ソリューション", revenue: 2_514_919, operatingIncome: 144_167 },
        { key: "regional", label: "地域通信", revenue: 1_220_807, operatingIncome: 188_247 },
        { key: "other", label: "その他", revenue: 495_186, operatingIncome: 29_502 },
      ],
      totals: {
        revenue: 7_362_154,
        segmentProfit: 843_968,
        elimination: -13_895,
        operatingIncome: 830_073,
      },
      source: nttKessanSource,
      note: "（6）セグメント情報に基づく",
    },
  ],
});

export const nttSegmentCompositionView = buildSegmentComposition(nttSegmentComposition);
