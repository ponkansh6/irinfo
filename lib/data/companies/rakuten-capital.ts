/**
 * Quarterly balance-sheet data for investment breakdown charts, in millions of yen.
 *
 * Debt is a reference value using only the consolidated balance-sheet
 * "bonds and borrowings" line. Securities, card, and bank business borrowings
 * are excluded. Rakuten's disclosed non-financial gross debt also includes
 * lease liabilities, so its definition differs from this series.
 * Equity is the consolidated balance-sheet amount attributable to owners of
 * the parent.
 */
import type { SourceRef } from "@/lib/data/schema";

const retrievedAt = "2026-12-12";

export const rakutenDebtSources: readonly SourceRef[] = [
  {
    label: "楽天グループ 2026年12月期第3四半期 決算説明会資料（非金融事業の有利子負債の定義）",
    url: "https://corp.rakuten.co.jp/investors/assets/doc/documents/26Q3PPT_J.pdf#page=61",
    retrievedAt,
    docType: "決算説明資料",
  },
];

export const rakutenCapital = [
  {
    period: "fy2024-q1",
    debt: 1_764_668,
    equity: 852_580,
    source:
      "https://corp.rakuten.co.jp/investors/assets/doc/documents/24Q1tanshin_J.pdf",
  },
  {
    period: "fy2024-q2",
    debt: 2_052_061,
    equity: 860_038,
    source:
      "https://corp.rakuten.co.jp/investors/assets/doc/documents/24Q2tanshin_J.pdf",
  },
  {
    period: "fy2024-q3",
    debt: 2_150_376,
    equity: 695_981,
    source:
      "https://corp.rakuten.co.jp/investors/assets/doc/documents/24Q3tanshin_J.pdf",
  },
  {
    period: "fy2024-q4",
    debt: 2_052_809,
    equity: 927_868,
    source:
      "https://corp.rakuten.co.jp/investors/assets/doc/documents/24Q4tanshin_J.pdf",
  },
  {
    period: "fy2025-q1",
    debt: 1_702_896,
    equity: 818_153,
    source:
      "https://corp.rakuten.co.jp/investors/assets/doc/documents/25Q1tanshin_J.pdf",
  },
  {
    period: "fy2025-q2",
    debt: 1_547_224,
    equity: 805_543,
    source:
      "https://corp.rakuten.co.jp/investors/assets/doc/documents/25Q2tanshin_J.pdf",
  },
  {
    period: "fy2025-q3",
    debt: 1_670_345,
    equity: 812_722,
    source:
      "https://corp.rakuten.co.jp/investors/assets/doc/documents/25Q3tanshin_J.pdf",
  },
  {
    period: "fy2025-q4",
    debt: 1_598_052,
    equity: 992_402,
    source:
      "https://corp.rakuten.co.jp/investors/assets/doc/documents/25Q4tanshin_J.pdf",
  },
  {
    period: "fy2026-q1",
    debt: 1_754_905,
    equity: 901_135,
    source:
      "https://corp.rakuten.co.jp/investors/assets/doc/documents/26Q1tanshin_J.pdf",
  },
  {
    period: "fy2026-q2",
    debt: 1_605_831,
    equity: 915_291,
    source:
      "https://corp.rakuten.co.jp/investors/assets/doc/documents/26Q2tanshin_J.pdf",
  },
  {
    period: "fy2026-q3",
    debt: 1_576_370,
    equity: 761_393,
    source:
      "https://corp.rakuten.co.jp/investors/assets/doc/documents/26Q3tanshin_J.pdf",
  },
] as const;
