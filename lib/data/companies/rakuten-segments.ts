import {
  rakutenSegmentKeys,
  rakutenSegmentEntrySchema,
  rakutenSegmentPeriodIdSchema,
  rakutenSegmentCompositionPeriodSchema,
  rakutenSegmentCompositionSchema,
  buildSegmentComposition,
  type RakutenSegmentComposition,
  type RakutenSegmentCompositionPeriod,
  type RakutenSegmentEntry,
} from "@/lib/data/segment-composition";
import { rakutenKessanSource } from "./rakuten";

export {
  rakutenSegmentKeys,
  rakutenSegmentEntrySchema,
  rakutenSegmentPeriodIdSchema,
  rakutenSegmentCompositionPeriodSchema,
  rakutenSegmentCompositionSchema,
  type RakutenSegmentComposition,
  type RakutenSegmentCompositionPeriod,
  type RakutenSegmentEntry,
};

const rawRakutenSegmentComposition = {
  unit: "百万円" as const,
  periods: [
    {
      periodId: "fy2025-q3" as const,
      periodLabel: "2025年12月期 第3四半期（累計）",
      segments: [
        { key: "internetService" as const, label: "インターネットサービス", revenue: 979_618, operatingIncome: 50_272 },
        { key: "fintech" as const, label: "フィンテック", revenue: 706_780, operatingIncome: 141_959 },
        { key: "mobile" as const, label: "モバイル", revenue: 341_537, operatingIncome: -127_105 },
      ],
      totals: {
        revenue: 2_027_935,
        internalRevenueAdjustment: -240_300,
        consolidatedRevenue: 1_787_635,
        segmentProfit: 65_126,
        internalProfitAdjustment: -6_774,
        nonGaapOperatingIncome: 58_352,
        nonGaapAdjustments: -57_006,
        operatingIncome: 1_346,
      },
      source: rakutenKessanSource,
      note: "2026年12月期第3四半期決算短信の前年同期比較値（AI関連費用の配賦変更に伴い遡及修正）",
    },
    {
      periodId: "fy2026-q3" as const,
      periodLabel: "2026年12月期 第3四半期（累計）",
      segments: [
        { key: "internetService" as const, label: "インターネットサービス", revenue: 1_003_036, operatingIncome: 60_597 },
        { key: "fintech" as const, label: "フィンテック", revenue: 876_734, operatingIncome: 195_719 },
        { key: "mobile" as const, label: "モバイル", revenue: 392_958, operatingIncome: -99_738 },
      ],
      totals: {
        revenue: 2_272_728,
        internalRevenueAdjustment: -266_610,
        consolidatedRevenue: 2_006_118,
        segmentProfit: 156_578,
        internalProfitAdjustment: -29_636,
        nonGaapOperatingIncome: 126_942,
        nonGaapAdjustments: -37_018,
        operatingIncome: 89_924,
      },
      source: rakutenKessanSource,
      note: "セグメント情報に基づく（Non-GAAP営業損益ベース、モバイルエコシステム貢献考慮後）",
    },
  ],
};

export const rakutenSegmentComposition = rakutenSegmentCompositionSchema.parse(rawRakutenSegmentComposition);

export const rakutenSegmentCompositionView = buildSegmentComposition(
  rakutenSegmentComposition,
  "売上収益",
  "セグメント損益",
  {
    labels: {
      revenue: "売上収益",
      profit: "セグメント損益",
      revenueTotal: "セグメント売上収益合計",
      profitTotal: "セグメント損益合計",
      comparisonPhrase: "2025年12月期第3四半期と2026年12月期第3四半期",
      captionRevenue: "売上収益",
      captionProfit: "セグメント損益",
    },
    notes: {
      revenueNote: "",
    },
  },
  "楽天は外部顧客別のセグメント収益を開示していないため、売上収益はセグメント間の内部取引等を含む。利益は内部取引等とNon-GAAP調整の2段階で連結営業利益に照合する。",
);
