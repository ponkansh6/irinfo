import type {
  NonGaapOperatingIncome,
  QuarterlyChartPoint,
} from "@/lib/data/quarterly";
import type { SourceRef } from "@/lib/data/schema";

const sources: readonly SourceRef[] = [
  {
    label: "2026年3月期 決算詳細資料",
    url: "https://newsroom.kddi.com/ir-news/assets/2026/kddi_ir-1148_4471/kddi_260512_data_LBXYp4.pdf",
    retrievedAt: "2026-12-13",
    docType: "その他",
  },
  {
    label: "2027年3月期 第2四半期決算詳細資料",
    url: "https://www.kddi.com/content/dam/kddi-com/extlib/files/corporate/ir/library/presentation/2027/pdf/kddi_261106_data_sN7ynb.pdf",
    retrievedAt: "2026-12-13",
    docType: "その他",
  },
];

function point(
  fiscalYear: number,
  quarter: 1 | 2 | 3 | 4,
  value: number | null,
): QuarterlyChartPoint {
  return {
    periodId: `fy${fiscalYear}-q${quarter}`,
    label: `${fiscalYear + 1}年3月期Q${quarter}`,
    fiscalYear,
    quarter,
    value,
    unit: "百万円",
  };
}

export const kddiAdjustedOperatingIncome: NonGaapOperatingIncome = {
  label: "調整後",
  note: "調整後営業利益は非経常的かつ大規模なコストやポートフォリオ見直しに伴う一時損益を除外した会社定義の指標です。決算詳細資料（Data Book）の四半期単独値を使用しています。調整後営業利益は2026年5月公表時に2026年3月期分から遡及表示されており、2025年3月期は開示なしです。現在の営業利益系列はIFRS基準です。各期の決算短信〔IFRS〕（連結）の累計値から累計差分で算出しています。",
  points: [
    point(2024, 1, null),
    point(2024, 2, null),
    point(2024, 3, null),
    point(2024, 4, null),
    point(2025, 1, 259_473),
    point(2025, 2, 296_229),
    point(2025, 3, 301_689),
    point(2025, 4, 294_448),
    point(2026, 1, 314_262),
    point(2026, 2, 318_820),
  ],
  sources,
};
