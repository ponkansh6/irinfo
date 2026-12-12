import type { SourceRef } from "@/lib/data/schema";

const retrievedAt = "2026-12-12";

const consolidatedCash = [
  5_369_133, 5_942_223, 5_886_875, 6_170_888, 4_918_469,
  5_379_231, 5_327_343, 5_837_566, 5_042_266, 4_490_477, 4_260_298,
] as const;

const bankCash = [
  4_782_363, 5_107_450, 4_960_123, 5_190_766, 4_231_875,
  4_719_235, 4_549_480, 4_907_520, 4_126_864, 3_744_912, 3_300_222,
] as const;
const cardCash = [
  88_554, 99_661, 95_844, 207_277, 86_691, 105_305,
  124_880, 220_900, 133_594, 140_235, 193_271,
] as const;
const securitiesCash = [
  299_684, 491_487, 506_644, 531_479, 384_435, 337_111,
  315_579, 395_024, 508_449, 339_650, 509_680,
] as const;
const lifeInsuranceCash = [
  3_336, 1_414, 5_406, 3_690, 4_473, 2_514,
  4_513, 2_847, 2_117, 1_940, 2_701,
] as const;
const generalInsuranceCash = [
  19_941, 9_274, 20_189, 23_974, 29_324, 23_560,
  21_680, 21_571, 37_110, 19_426, 21_653,
] as const;

/** The residual is a reference estimate and does not apply consolidation eliminations. */
export const rakutenCash: {
  values: readonly (number | null)[];
  warning: string;
  methodology: string;
  sources: readonly SourceRef[];
} = {
  // Values are ordered FY2024 Q1 through FY2026 Q3, in millions of yen.
  values: consolidatedCash.map((value, index) =>
    value - bankCash[index] - cardCash[index] - securitiesCash[index] - lifeInsuranceCash[index] - generalInsuranceCash[index],
  ),
  warning: "金融5社の個別現金残高を連結現金から差し引いた参考値です。連結消去を反映していません。",
  methodology:
    "公式データシートの連結貸借対照表にある現金及び現金同等物から、銀行・カード・証券・生命保険・損害保険の各社BSにある現金及び現金同等物を単純控除しています。金融子会社の単体値を使った参考値のため、連結消去を反映した金融事業除外額とは一致しない場合があります。",
  sources: [
    {
      label: "楽天グループ 2026年12月期第3四半期 詳細データシート（連結・金融子会社BS）",
      url: "https://corp.rakuten.co.jp/investors/assets/doc/documents/26Q3Datasheet.xlsx",
      retrievedAt,
      docType: "決算説明資料",
    },
  ],
};
