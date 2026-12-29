import type { SourceRef } from "@/lib/data/schema";
import type { CapitalRecord } from "./capital-chart";

const retrievedAt = "2026-12-16";

export const softbankDebtSources: readonly SourceRef[] = [
  {
    label: "ソフトバンク 2026年3月期 決算データシート",
    url: "https://www.softbank.jp/corp/set/data/ir/documents/presentations/fy2025/results/pdf/sbkk_earnings_datasheet_pdf_20260511.pdf",
    retrievedAt,
    docType: "決算説明資料",
  },
  {
    label: "ソフトバンク 2027年3月期 第2四半期 決算データシート",
    url: "https://www.softbank.jp/corp/set/data/ir/documents/presentations/fy2026/results/pdf/sbkk_earnings_datasheet_pdf_20261109.pdf",
    retrievedAt,
    docType: "決算説明資料",
  },
];

// debt is the datasheet series "ソフトバンク（LINEヤフーグループ、PayPay等除く）"
// in billions of yen multiplied by 1,000 to express millions of yen.
// equity is the consolidated balance-sheet amount attributable to owners of the parent.
export const softbankCapital: readonly CapitalRecord[] = [
  { period: "fy2024-q1", debt: 4_827_500, equity: 2_352_029, source: "https://www.softbank.jp/corp/set/data/ir/documents/financial_reports/fy2024/pdf/sbkk_financial_report_20240806.pdf" },
  { period: "fy2024-q2", debt: 4_434_500, equity: 2_519_574, source: "https://www.softbank.jp/corp/set/data/ir/documents/financial_reports/fy2024/pdf/sbkk_financial_report_20241108.pdf" },
  { period: "fy2024-q3", debt: 4_414_600, equity: 2_645_254, source: "https://www.softbank.jp/corp/set/data/ir/documents/financial_reports/fy2024/pdf/sbkk_financial_report_20250210.pdf" },
  { period: "fy2024-q4", debt: 4_278_800, equity: 2_743_630, source: "https://www.softbank.jp/corp/set/data/ir/documents/financial_reports/fy2024/pdf/sbkk_financial_report_20250508.pdf" },
  { period: "fy2025-q1", debt: 4_540_600, equity: 2_701_383, source: "https://www.softbank.jp/corp/set/data/ir/documents/financial_reports/fy2025/pdf/sbkk_financial_report_20250805.pdf" },
  { period: "fy2025-q2", debt: 4_519_200, equity: 2_909_070, source: "https://www.softbank.jp/corp/set/data/ir/documents/financial_reports/fy2025/pdf/sbkk_financial_report_20251105.pdf" },
  { period: "fy2025-q3", debt: 4_664_900, equity: 2_856_847, source: "https://www.softbank.jp/corp/set/data/ir/documents/financial_reports/fy2025/pdf/sbkk_financial_report_20260209.pdf" },
  { period: "fy2025-q4", debt: 4_531_600, equity: 2_957_859, source: "https://www.softbank.jp/corp/set/data/ir/documents/financial_reports/fy2025/pdf/sbkk_financial_report_20260511.pdf" },
  { period: "fy2026-q1", debt: 5_146_700, equity: 2_912_232, source: "https://www.softbank.jp/corp/set/data/ir/documents/financial_reports/fy2026/pdf/sbkk_financial_report_20260804.pdf" },
  { period: "fy2026-q2", debt: 5_105_000, equity: 3_118_049, source: "https://www.softbank.jp/corp/set/data/ir/documents/financial_reports/fy2026/pdf/sbkk_financial_report_20261109.pdf" },
];
