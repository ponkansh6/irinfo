import type { SourceRef } from "@/lib/data/schema";

const retrievedAt = "2026-12-12";

const consolidatedCash = [
  1_114_248, 1_207_863, 1_198_183, 1_000_994, 2_025_143,
  3_318_018, 2_816_904, 1_921_882, 2_387_389, 2_172_686,
] as const;

// Bank cash was disclosed in units of 100 million yen. Convert it to million yen.
const bankCash = [0, 0, 0, 0, 0, 0, 1_491_500, 895_100, 1_076_600, 948_700] as const;

export const nttCash: {
  values: readonly (number | null)[];
  warning: string;
  methodology: string;
  sources: readonly SourceRef[];
} = {
  // Values are ordered FY2024 Q1 through FY2026 Q2, in millions of yen.
  values: consolidatedCash.map((value, index) => value - bankCash[index]),
  warning:
    "2025年度Q2までは銀行連結前の連結残高です。Q3以降は開示された銀行連結分のみを連結残高から差し引いた概算値で、銀行以外の金融事業分を含みます。",
  methodology:
    "決算短信の連結貸借対照表にある現金及び現金同等物から、2025年度Q3以降は連結説明資料に億円単位で記載された住信SBIネット銀行（現ドコモSMTBネット銀行）の現金及び現金同等物を百万円に換算して差し引いています。差引値は概算です。Q3は休日影響を調整した値ではなく、決算短信の期末残高を使用しています。銀行以外の金融事業は含まれます。",
  sources: [
    {
      label: "NTT 2025年度第3四半期 銀行連結影響の説明",
      url: "https://group.ntt/jp/ir/library/presentation/2025/260205.pdf#page=17",
      retrievedAt,
      docType: "決算説明資料",
    },
    {
      label: "NTT 2025年度通期 銀行連結影響の説明",
      url: "https://group.ntt/jp/ir/library/presentation/2025/260508.pdf#page=34",
      retrievedAt,
      docType: "決算説明資料",
    },
    {
      label: "NTT 2026年度第1四半期 銀行連結影響の説明",
      url: "https://group.ntt/jp/ir/library/presentation/2026/260806.pdf#page=16",
      retrievedAt,
      docType: "決算説明資料",
    },
    {
      label: "NTT 2026年度第2四半期 銀行連結影響の説明",
      url: "https://group.ntt/jp/ir/library/presentation/2026/261104.pdf#page=18",
      retrievedAt,
      docType: "決算説明資料",
    },
  ],
};
