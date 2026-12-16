import type { SourceRef } from "@/lib/data/schema";
import type { CapitalRecord } from "./capital-chart";

const retrievedAt = "2026-12-16";

export const kddiDebtSources: readonly SourceRef[] = [
  {
    label: "2026年3月期 第1四半期決算詳細資料",
    url: "https://kabuyoho-sls-disclose.ifis.co.jp/a3a/140120250731526690.pdf",
    retrievedAt,
    docType: "決算説明資料",
  },
  {
    label: "2027年3月期 第2四半期決算詳細資料",
    url: "https://www.kddi.com/content/dam/kddi-com/extlib/files/corporate/ir/library/presentation/2027/pdf/kddi_261106_data_sN7ynb.pdf",
    retrievedAt,
    docType: "決算説明資料",
  },
];

// debt is the disclosed interest-bearing debt balance excluding
// au Financial Holdings from the detailed earnings materials.
// equity is the consolidated balance-sheet amount attributable to owners of the parent.
// 2026年3月31日に公表された過年度訂正の対象期は訂正版・訂正後の比較情報を採用したため、
// 自己資本も訂正後値である。
export const kddiCapital: readonly CapitalRecord[] = [
  { period: "fy2024-q1", debt: 2_483_785, equity: 5_201_700, source: "https://www.kddi.com/content/dam/kddi-com/extlib/files/corporate/ir/library/presentation/2025/pdf/kddi_2025_1qc_r_yD80Ww.pdf" },
  { period: "fy2024-q2", debt: 2_459_664, equity: 5_055_432, source: "https://www.kddi.com/content/dam/kddi-com/extlib/files/corporate/ir/library/presentation/2026/pdf/kddi_2026_2qc_r_ZKqaIm.pdf" },
  { period: "fy2024-q3", debt: 2_917_347, equity: 5_054_529, source: "https://www.kddi.com/content/dam/kddi-com/extlib/files/corporate/ir/library/presentation/2025/pdf/kddi_2025_3qc_r_mXws2C.pdf" },
  { period: "fy2024-q4", debt: 2_818_884, equity: 5_032_495, source: "https://www.kddi.com/content/dam/kddi-com/extlib/files/corporate/ir/library/presentation/2025/pdf/kddi_2025_4qc_r_RILYRq.pdf" },
  { period: "fy2025-q1", debt: 3_116_781, equity: 5_047_983, source: "https://www.kddi.com/content/dam/kddi-com/extlib/files/corporate/ir/library/presentation/2026/pdf/kddi_2026_1qc_r_nM1vNE.pdf" },
  { period: "fy2025-q2", debt: 3_253_816, equity: 4_853_503, source: "https://www.kddi.com/content/dam/kddi-com/extlib/files/corporate/ir/library/presentation/2026/pdf/kddi_2026_2qc_r_ZKqaIm.pdf" },
  { period: "fy2025-q3", debt: 3_491_269, equity: 4_927_017, source: "https://www.kddi.com/content/dam/kddi-com/extlib/files/corporate/ir/library/presentation/2026/pdf/kddi_2026_3qc_tswo7u.pdf" },
  { period: "fy2025-q4", debt: 3_269_350, equity: 5_076_738, source: "https://www.kddi.com/content/dam/kddi-com/extlib/files/corporate/ir/library/presentation/2026/pdf/kddi_2026_4qc_PsXBu3.pdf" },
  { period: "fy2026-q1", debt: 3_724_176, equity: 5_127_098, source: "https://www.kddi.com/content/dam/kddi-com/extlib/files/corporate/ir/library/presentation/2027/pdf/kddi_2027_1qc_fRT19b.pdf" },
  { period: "fy2026-q2", debt: 3_551_169, equity: 5_001_786, source: "https://www.kddi.com/content/dam/kddi-com/extlib/files/corporate/ir/library/presentation/2027/pdf/kddi_2027_2qc_QMvjv1.pdf" },
];
