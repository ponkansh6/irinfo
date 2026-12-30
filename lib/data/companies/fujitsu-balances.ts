import type { RatioBalance } from "./comparison-ratio-inputs";

const base = "https://global.fujitsu/-/media/Project/Fujitsu/Fujitsu-HQ/ir/documents/Financial_Results/";
// 連結財政状態計算書の現金、親会社持分、流動及び非流動の借入金・リース負債。
const rows: readonly [string, string, number, number, number, number][] = [
  ["fy2022-q4", `${base}2023/FY/2023FY-Financial-Results-ja.pdf`, 355901, 1586835, 103577, 107598],
  ["fy2023-q1", `${base}2023/Q1/2023Q1-Financial-Results-ja.pdf`, 465948, 1642065, 123093, 110757],
  ["fy2023-q2", `${base}2023/Q2/2023Q2-Financial-Results-ja.pdf`, 360803, 1665744, 116973, 104946],
  ["fy2023-q3", `${base}2023/Q3/2023Q3-Financial-Results-ja.pdf`, 363836, 1603345, 128980, 105451],
  ["fy2023-q4", `${base}2023/FY/2023FY-Financial-Results-ja.pdf`, 342139, 1752393, 136692, 108984],
  ["fy2024-q1", `${base}2024/Q1/2024Q1-Financial-Results-ja.pdf`, 476371, 1777626, 172623, 110813],
  ["fy2024-q2", `${base}2024/Q2/2024Q2-Financial-Results-ja.pdf`, 356667, 1731324, 186924, 98987],
  ["fy2024-q3", `${base}2024/Q3/2024Q3-Financial-Results-ja.pdf`, 307865, 1684248, 339014, 99904],
  ["fy2024-q4", `${base}2024/FY/2024FY-Financial-Results-ja.pdf`, 236079, 1740965, 146992, 100100],
  ["fy2025-q1", `${base}2025Q1_Financial_Results_ja.pdf`, 641442, 1889015, 99410, 96901],
  ["fy2025-q2", `${base}2025Q2-Financial-Results-ja.pdf`, 647637, 1973021, 102556, 94800],
  ["fy2025-q3", `${base}FY2025/Q3/2025Q3-Financial-Results-ja.pdf`, 454779, 1999102, 40310, 94542],
  ["fy2025-q4", "https://resources.global.fujitsu/prir/2026/07/2026Q1-Financial-Results-ja.pdf", 450366, 2028787, 42797, 90297],
  ["fy2026-q1", "https://resources.global.fujitsu/prir/2026/07/2026Q1-Financial-Results-ja.pdf", 597934, 2035328, 42226, 91473],
  ["fy2026-q2", "https://resources.global.fujitsu/prir/2026/10/2026Q2-Financial-Results-ja.pdf", 413389, 2042743, 40487, 86050],
];
export const fujitsuRatioBalances: readonly RatioBalance[] = rows.map(([period, url, cash, equity, currentDebt, longDebt]) => ({
  period, cash, equity, debt: currentDebt + longDebt,
  sources: [{ label: `富士通 ${period} 連結決算短信`, url, retrievedAt: "2026-12-30", docType: "決算短信" }],
}));
