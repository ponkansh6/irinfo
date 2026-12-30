import type { RatioBalance } from "./comparison-ratio-inputs";

// 各期の現金、親会社持分、社債・借入金とリース負債（流動・非流動）。百万円。
const rows: readonly [string, string, number, number, number, number, number, number][] = [
  ["fy2022-q4", "https://jpn.nec.com/press/202404/images/2601-01-01.pdf", 419462, 1623817, 130867, 47056, 320794, 109764],
  ["fy2023-q1", "https://jpn.nec.com/press/202307/images/2801-01-01.pdf", 477665, 1666750, 152480, 53597, 295828, 124554],
  ["fy2023-q2", "https://jpn.nec.com/press/202310/images/3001-01-01.pdf", 403097, 1696830, 133394, 55930, 334436, 118034],
  ["fy2023-q3", "https://jpn.nec.com/press/202401/images/3001-01-01.pdf", 382972, 1698582, 194942, 54404, 304483, 114423],
  ["fy2023-q4", "https://jpn.nec.com/press/202404/images/2601-01-01.pdf", 476490, 1915613, 84665, 52579, 298279, 113121],
  ["fy2024-q1", "https://jpn.nec.com/press/202407/images/3001-01-01.pdf", 509776, 1940396, 75101, 53730, 284397, 169455],
  ["fy2024-q2", "https://jpn.nec.com/press/202410/images/2901-01-01.pdf", 483984, 1903229, 134271, 51411, 304520, 157210],
  ["fy2024-q3", "https://group.nec/assets/global/ja/about/ir/library/pdf/202501/images/3001-01-01.pdf", 480905, 1986002, 208989, 55243, 258466, 162066],
  ["fy2024-q4", "https://group.nec/assets/global/ja/about/ir/library/pdf/202504/images/2801-01-01.pdf", 584615, 1952018, 233886, 52519, 255842, 124112],
  ["fy2025-q1", "https://group.nec/assets/global/ja/about/ir/library/pdf/202507/images/2901-01-01.pdf", 526692, 1893294, 81651, 53108, 256658, 122068],
  ["fy2025-q2", "https://group.nec/assets/global/ja/about/ir/library/pdf/202510/images/2901-01-01.pdf", 454116, 1971357, 70241, 52003, 286866, 116350],
  ["fy2025-q3", "https://group.nec/assets/global/ja/about/ir/library/pdf/202601/images/2901-01-01.pdf", 441337, 2066464, 65269, 53071, 272103, 122931],
  ["fy2025-q4", "https://group.nec/assets/global/ja/about/ir/library/pdf/260428/2804-01-01.pdf", 659034, 2196578, 54966, 51412, 272107, 110730],
  ["fy2026-q1", "https://group.nec/assets/global/ja/about/ir/library/pdf/202607/2907-01-01.pdf", 434699, 2234070, 94476, 54626, 307486, 134779],
  ["fy2026-q2", "https://group.nec/assets/global/ja/about/ir/library/pdf/202610/2810-01-01.pdf", 435790, 2253990, 271549, 52096, 325518, 125560],
];
export const necRatioBalances: readonly RatioBalance[] = rows.map(([period, url, cash, equity, currentDebt, currentLease, longDebt, longLease]) => ({
  period, cash, equity, debt: currentDebt + currentLease + longDebt + longLease,
  sources: [{ label: `NEC ${period} 連結決算短信`, url, retrievedAt: "2026-12-30", docType: "決算短信" }],
}));
