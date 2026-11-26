export const RETRIEVED_AT = "2026-11-26";

export const NTT_IR_RESULTS_URL =
  "https://group.ntt/jp/ir/library/results/";

export const SOURCES = {
  "fy2024-q1": {
    label: "2024年度 第1四半期決算短信",
    url: "https://group.ntt/jp/ir/library/results/2024/pdf/fy2024q1kessan0807.pdf",
    retrievedAt: RETRIEVED_AT,
    docType: "決算短信",
  },
  "fy2024-q2": {
    label: "2025年度 第2四半期（中間期）決算短信〔IFRS〕（連結）",
    url: "https://group.ntt/jp/ir/library/results/2025/pdf/fy2025q2kessan1104.pdf",
    retrievedAt: RETRIEVED_AT,
    docType: "決算短信",
  },
  "fy2024-q3": {
    label: "2024年度 第3四半期決算短信",
    url: "https://group.ntt/jp/ir/library/results/2024/pdf/fy2024q3kessan0207.pdf",
    retrievedAt: RETRIEVED_AT,
    docType: "決算短信",
  },
  "fy2024-q4": {
    label: "2024年度 通期決算短信",
    url: "https://group.ntt/jp/ir/library/results/2024/pdf/fy2024q4kessan0509.pdf",
    retrievedAt: RETRIEVED_AT,
    docType: "決算短信",
  },
  "fy2025-q1": {
    label: "2025年度 第1四半期決算短信",
    url: "https://group.ntt/jp/ir/library/results/2025/pdf/fy2025q1kessan0806.pdf",
    retrievedAt: RETRIEVED_AT,
    docType: "決算短信",
  },
  "fy2025-q2": {
    label: "2026年度 第2四半期 決算短信",
    url: "https://group.ntt/jp/ir/library/results/2026/pdf/fy2026q2kessan1104.pdf",
    retrievedAt: RETRIEVED_AT,
    docType: "決算短信",
  },
  "fy2025-q3": {
    label: "2025年度 第3四半期決算短信",
    url: "https://group.ntt/jp/ir/library/results/2025/pdf/fy2025q3kessan0205.pdf",
    retrievedAt: RETRIEVED_AT,
    docType: "決算短信",
  },
  "fy2025-q4": {
    label: "2025年度 通期決算短信",
    url: "https://group.ntt/jp/ir/library/results/2025/pdf/fy2025q4kessan0508.pdf",
    retrievedAt: RETRIEVED_AT,
    docType: "決算短信",
  },
  "fy2026-q1": {
    label: "2026年度 第1四半期決算短信",
    url: "https://group.ntt/jp/ir/library/results/2026/pdf/fy2026q1kessan0806.pdf",
    retrievedAt: RETRIEVED_AT,
    docType: "決算短信",
  },
  "fy2026-q2": {
    label: "2026年度 第2四半期 決算短信",
    url: "https://group.ntt/jp/ir/library/results/2026/pdf/fy2026q2kessan1104.pdf",
    retrievedAt: RETRIEVED_AT,
    docType: "決算短信",
  },
} as const;

export type CumulativeFixtureKey = keyof typeof SOURCES;

export const CUMULATIVE_FIXTURES: Record<
  CumulativeFixtureKey,
  Record<"operatingRevenue" | "operatingIncome" | "netIncomeAttributableToOwners", number>
> = {
  "fy2024-q1": {
    operatingRevenue: 3_240_023,
    operatingIncome: 435_817,
    netIncomeAttributableToOwners: 274_136,
  },
  "fy2024-q2": {
    operatingRevenue: 6_590_625,
    operatingIncome: 920_255,
    netIncomeAttributableToOwners: 554_792,
  },
  "fy2024-q3": {
    operatingRevenue: 10_049_724,
    operatingIncome: 1_399_233,
    netIncomeAttributableToOwners: 850_691,
  },
  "fy2024-q4": {
    operatingRevenue: 13_704_727,
    operatingIncome: 1_649_571,
    netIncomeAttributableToOwners: 1_000_016,
  },
  "fy2025-q1": {
    operatingRevenue: 3_262_039,
    operatingIncome: 405_193,
    netIncomeAttributableToOwners: 259_714,
  },
  "fy2025-q2": {
    operatingRevenue: 6_772_713,
    operatingIncome: 945_029,
    netIncomeAttributableToOwners: 595_651,
  },
  "fy2025-q3": {
    operatingRevenue: 10_421_038,
    operatingIncome: 1_457_145,
    netIncomeAttributableToOwners: 926_060,
  },
  "fy2025-q4": {
    operatingRevenue: 14_409_121,
    operatingIncome: 1_706_221,
    netIncomeAttributableToOwners: 1_037_032,
  },
  "fy2026-q1": {
    operatingRevenue: 3_617_707,
    operatingIncome: 425_149,
    netIncomeAttributableToOwners: 274_830,
  },
  "fy2026-q2": {
    operatingRevenue: 7_362_154,
    operatingIncome: 830_073,
    netIncomeAttributableToOwners: 500_193,
  },
};

export const QUARTER_FIXTURES = {
  operatingRevenue: [
    3_240_023, 3_350_602, 3_459_099, 3_655_003, 3_262_039, 3_510_674,
    3_648_325, 3_988_083, 3_617_707, 3_744_447,
  ],
  operatingIncome: [
    435_817, 484_438, 478_978, 250_338, 405_193, 539_836, 512_116,
    249_076, 425_149, 404_924,
  ],
  netIncomeAttributableToOwners: [
    274_136, 280_656, 295_899, 149_325, 259_714, 335_937, 330_409,
    110_972, 274_830, 225_363,
  ],
} as const;

export const QUARTER_LABELS = [
  "2024年度Q1",
  "2024年度Q2",
  "2024年度Q3",
  "2024年度Q4",
  "2025年度Q1",
  "2025年度Q2",
  "2025年度Q3",
  "2025年度Q4",
  "2026年度Q1",
  "2026年度Q2",
] as const;
