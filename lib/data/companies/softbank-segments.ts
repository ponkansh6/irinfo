import {
  softbankSegmentCompositionSchema,
  buildSegmentComposition,
} from "@/lib/data/segment-composition";
import { softbankKessanSource } from "./softbank";

export const softbankSegmentComposition = softbankSegmentCompositionSchema.parse({
  unit: "百万円" as const,
  periods: [
    {
      periodId: "fy2025-q2" as const,
      periodLabel: "2026年3月期 第2四半期（中間期累計）",
      segments: [
        { key: "consumer" as const, label: "コンシューマ", revenue: 1_467_836, operatingIncome: 330_851 },
        { key: "enterprise" as const, label: "エンタープライズ", revenue: 464_437, operatingIncome: 104_070 },
        { key: "distribution" as const, label: "ディストリビューション", revenue: 430_235, operatingIncome: 21_988 },
        { key: "mediaEc" as const, label: "メディア・EC", revenue: 809_252, operatingIncome: 167_529 },
        { key: "finance" as const, label: "ファイナンス", revenue: 177_280, operatingIncome: 38_531 },
        { key: "other" as const, label: "その他", revenue: 51_795, operatingIncome: -33_517 },
      ],
      totals: {
        revenue: 3_400_835,
        segmentProfit: 629_452,
        elimination: -558,
        operatingIncome: 628_894,
      },
      source: softbankKessanSource,
      note: "2027年3月期第2四半期決算短信の前年同期比較値",
    },
    {
      periodId: "fy2026-q2" as const,
      periodLabel: "2027年3月期 第2四半期（中間期累計）",
      segments: [
        { key: "consumer" as const, label: "コンシューマ", revenue: 1_593_740, operatingIncome: 322_927 },
        { key: "enterprise" as const, label: "エンタープライズ", revenue: 516_573, operatingIncome: 124_785 },
        { key: "distribution" as const, label: "ディストリビューション", revenue: 516_570, operatingIncome: 25_440 },
        { key: "mediaEc" as const, label: "メディア・EC", revenue: 882_515, operatingIncome: 126_479 },
        { key: "finance" as const, label: "ファイナンス", revenue: 224_186, operatingIncome: 67_016 },
        { key: "other" as const, label: "その他", revenue: 65_163, operatingIncome: -26_420 },
      ],
      totals: {
        revenue: 3_798_747,
        segmentProfit: 640_227,
        elimination: 1_907,
        operatingIncome: 642_134,
      },
      source: softbankKessanSource,
      note: "セグメント情報に基づく（セグメント利益は営業利益）",
    },
  ],
});

export const softbankSegmentCompositionView = buildSegmentComposition(
  softbankSegmentComposition,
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
        "売上高は外部顧客への売上高です。セグメント利益は営業利益で、その他は損失です。メディア・ECのセグメント利益にはLINE MAN CORPORATION PTE. LTD.の子会社化に伴う段階取得に係る差益44,377百万円が含まれます。",
    },
  },
  "報告セグメントはコンシューマ・エンタープライズ・ディストリビューション・メディア・EC・ファイナンスの5区分です。2027年3月期第1四半期からエンタープライズ事業の売上高内訳の管理区分が「モバイル・固定・ソリューション等」から「通信・ソリューション・クラウド・AI」に変更されています（報告セグメント自体の変更ではありません）。セグメント利益は調整額を経て連結営業利益に照合します。",
);
