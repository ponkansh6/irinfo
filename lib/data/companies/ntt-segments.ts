import { nttKessanSource } from "./ntt";
import { segmentCompositionSchema, buildSegmentComposition } from "../segment-composition";

export const nttSegmentComposition = segmentCompositionSchema.parse({
  periodId: "fy2026-q2",
  periodLabel: "2026年度 第2四半期（中間期累計）",
  unit: "百万円",
  segments: [
    { key: "ict",      label: "総合ICT",                 revenue: 3_131_242, operatingIncome: 482_052 },
    { key: "global",   label: "グローバル・ソリューション", revenue: 2_514_919, operatingIncome: 144_167 },
    { key: "regional", label: "地域通信",                 revenue: 1_220_807, operatingIncome: 188_247 },
    { key: "other",    label: "その他",                   revenue:   495_186, operatingIncome:  29_502 },
  ],
  totals: {
    revenue: 7_362_154,
    segmentProfit: 843_968,
    elimination: -13_895,
    operatingIncome: 830_073,
  },
  source: nttKessanSource,
  note: "（6）セグメント情報に基づく",
});

export const nttSegmentCompositionView = buildSegmentComposition(nttSegmentComposition);
