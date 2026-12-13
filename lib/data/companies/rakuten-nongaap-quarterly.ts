import type {
  NonGaapOperatingIncome,
  QuarterlyChartPoint,
} from "@/lib/data/quarterly";
import type { SourceRef } from "@/lib/data/schema";

const source: SourceRef = {
  label: "2026年12月期 第3四半期決算データシート",
  url: "https://corp.rakuten.co.jp/investors/assets/doc/documents/26Q3Datasheet.xlsx",
  retrievedAt: "2026-12-13",
  docType: "その他",
};

function point(
  fiscalYear: number,
  quarter: 1 | 2 | 3 | 4,
  value: number,
): QuarterlyChartPoint {
  return {
    periodId: `fy${fiscalYear}-q${quarter}`,
    label: `${fiscalYear}年12月期Q${quarter}`,
    fiscalYear,
    quarter,
    value,
    unit: "百万円",
  };
}

export const rakutenNonGaapOperatingIncome: NonGaapOperatingIncome = {
  label: "Non-GAAP",
  note: "Non-GAAP営業利益はIFRS営業利益から非経常項目やその他の調整項目を控除した会社定義の指標です。公式データシート（2026年12月期 第3四半期決算データシート）PL「Non-GAAP 営業利益」行の四半期単独値を使用しています。現在の営業利益系列はIFRS基準です。各期の決算短信〔IFRS〕（連結）の累計値から累計差分で算出しています。",
  points: [
    point(2024, 1, -25_449),
    point(2024, 2, -11_825),
    point(2024, 3, 12_342),
    point(2024, 4, 31_979),
    point(2025, 1, -305),
    point(2025, 2, 20_056),
    point(2025, 3, 38_601),
    point(2025, 4, 47_925),
    point(2026, 1, 36_299),
    point(2026, 2, 42_035),
    point(2026, 3, 48_608),
  ],
  sources: [source],
};
