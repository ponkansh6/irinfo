import {
  kddiSegmentCompositionSchema,
  buildSegmentComposition,
} from "@/lib/data/segment-composition";
import { kddiKessanSource } from "./kddi";

export const kddiSegmentComposition = kddiSegmentCompositionSchema.parse({
  unit: "百万円" as const,
  periods: [
    {
      periodId: "fy2025-q2" as const,
      periodLabel: "2026年3月期 第2四半期（中間期累計）",
      segments: [
        { key: "telecomCore" as const, label: "テレコムコア", revenue: 2_090_880, operatingIncome: 373_299 },
        { key: "personalGrowth" as const, label: "パーソナルグロース", revenue: 523_579, operatingIncome: 110_840 },
        { key: "businessGrowth" as const, label: "ビジネスグロース", revenue: 242_917, operatingIncome: 33_656 },
        { key: "other" as const, label: "その他", revenue: 58_628, operatingIncome: 38_988 },
      ],
      totals: {
        revenue: 2_916_005,
        segmentProfit: 556_783,
        elimination: -1_081,
        adjustedOperatingIncome: 555_702,
        adjustmentItems: -698,
        operatingIncome: 555_004,
      },
      source: kddiKessanSource,
      note: "2027年3月期第2四半期決算短信の前年同期比較値（新セグメント区分で遡及表示）",
    },
    {
      periodId: "fy2026-q2" as const,
      periodLabel: "2027年3月期 第2四半期（中間期累計）",
      segments: [
        { key: "telecomCore" as const, label: "テレコムコア", revenue: 2_165_374, operatingIncome: 435_673 },
        { key: "personalGrowth" as const, label: "パーソナルグロース", revenue: 562_888, operatingIncome: 114_935 },
        { key: "businessGrowth" as const, label: "ビジネスグロース", revenue: 267_797, operatingIncome: 39_967 },
        { key: "other" as const, label: "その他", revenue: 56_754, operatingIncome: 43_380 },
      ],
      totals: {
        revenue: 3_052_811,
        segmentProfit: 633_954,
        elimination: -873,
        adjustedOperatingIncome: 633_082,
        adjustmentItems: -73_791,
        operatingIncome: 559_291,
      },
      source: kddiKessanSource,
      note: "セグメント情報に基づく（セグメント利益は調整後営業利益ベース）",
    },
  ],
});

export const kddiSegmentCompositionView = buildSegmentComposition(
  kddiSegmentComposition,
  "売上高",
  "セグメント利益",
  {
    labels: {
      revenue: "売上高",
      profit: "セグメント利益",
      revenueTotal: "外部顧客合計",
      profitTotal: "セグメント利益合計",
      comparisonPhrase: "2026年3月期第2四半期と2027年3月期第2四半期",
    },
    notes: {
      revenueNote:
        "売上高は外部顧客への売上高です。セグメント利益は非経常的な損益やポートフォリオ見直しに伴う一時損益を除外した調整後営業利益ベースです。",
    },
  },
  "2027年3月期から報告セグメントがテレコムコア・パーソナルグロース・ビジネスグロースの3区分に再編され、前年同期も新区分で表示されている。セグメント利益は調整額を経て調整後営業利益に、調整項目を経て営業利益に照合する。",
);
