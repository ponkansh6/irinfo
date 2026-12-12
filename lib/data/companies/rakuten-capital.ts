/**
 * Quarterly balance-sheet data for ROIC-related charts, in millions of yen.
 *
 * Debt is the sum of the consolidated balance-sheet lines for bonds and
 * borrowings, securities business borrowings, card business bonds and
 * borrowings, and bank business borrowings. This includes debt reported by
 * the financial businesses and excludes deposits, securities business
 * financial liabilities, other financial liabilities, and lease liabilities.
 * Equity is the consolidated balance-sheet amount attributable to owners of
 * the parent.
 */
export const rakutenCapital = [
  {
    period: "fy2024-q1",
    debt: 5_097_737,
    equity: 852_580,
    source:
      "https://corp.rakuten.co.jp/investors/assets/doc/documents/24Q1tanshin_J.pdf",
  },
  {
    period: "fy2024-q2",
    debt: 5_437_272,
    equity: 860_038,
    source:
      "https://corp.rakuten.co.jp/investors/assets/doc/documents/24Q2tanshin_J.pdf",
  },
  {
    period: "fy2024-q3",
    debt: 5_563_772,
    equity: 695_981,
    source:
      "https://corp.rakuten.co.jp/investors/assets/doc/documents/24Q3tanshin_J.pdf",
  },
  {
    period: "fy2024-q4",
    debt: 5_461_713,
    equity: 927_868,
    source:
      "https://corp.rakuten.co.jp/investors/assets/doc/documents/24Q4tanshin_J.pdf",
  },
  {
    period: "fy2025-q1",
    debt: 5_250_140,
    equity: 818_153,
    source:
      "https://corp.rakuten.co.jp/investors/assets/doc/documents/25Q1tanshin_J.pdf",
  },
  {
    period: "fy2025-q2",
    debt: 5_312_497,
    equity: 805_543,
    source:
      "https://corp.rakuten.co.jp/investors/assets/doc/documents/25Q2tanshin_J.pdf",
  },
  {
    period: "fy2025-q3",
    debt: 5_452_056,
    equity: 812_722,
    source:
      "https://corp.rakuten.co.jp/investors/assets/doc/documents/25Q3tanshin_J.pdf",
  },
  {
    period: "fy2025-q4",
    debt: 5_569_622,
    equity: 992_402,
    source:
      "https://corp.rakuten.co.jp/investors/assets/doc/documents/25Q4tanshin_J.pdf",
  },
  {
    period: "fy2026-q1",
    debt: 5_654_297,
    equity: 901_135,
    source:
      "https://corp.rakuten.co.jp/investors/assets/doc/documents/26Q1tanshin_J.pdf",
  },
  {
    period: "fy2026-q2",
    debt: 4_796_177,
    equity: 915_291,
    source:
      "https://corp.rakuten.co.jp/investors/assets/doc/documents/26Q2tanshin_J.pdf",
  },
  {
    period: "fy2026-q3",
    debt: 4_264_770,
    equity: 761_393,
    source:
      "https://corp.rakuten.co.jp/investors/assets/doc/documents/26Q3tanshin_J.pdf",
  },
] as const;
