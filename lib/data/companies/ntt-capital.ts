import type { SourceRef } from "@/lib/data/schema";

const retrievedAt = "2026-12-12";

export const nttDebtSources: readonly SourceRef[] = [
  {
    label: "NTT 2025年度第3四半期 連結サマリー",
    url: "https://group.ntt/jp/ir/library/timely_disclosure/2025/pdf/035.pdf#page=2",
    retrievedAt,
    docType: "決算説明資料",
  },
  {
    label: "NTT 2026年度第2四半期 連結サマリー",
    url: "https://group.ntt/jp/ir/library/timely_disclosure/2026/pdf/016.pdf#page=5",
    retrievedAt,
    docType: "決算説明資料",
  },
];

// Until FY2025 Q2, use consolidated debt from before NTT DOCOMO Financial Group's bank
// consolidation. From FY2025 Q3 onward, use finance-business-excluded debt. FY2025 Q3 is
// calculated by subtracting the disclosed finance-business amount from consolidated debt.
// Later periods use the reclassified reference figures disclosed directly by NTT.
export const nttCapital = [
  {
    period: "fy2024-q1",
    debt: 10_577_025,
    equity: 9_968_123,
    source:
      "https://group.ntt/jp/ir/library/results/2024/pdf/fy2024q1kessan0807.pdf",
  },
  {
    period: "fy2024-q2",
    debt: 9_806_449,
    equity: 9_990_849,
    source:
      "https://group.ntt/jp/ir/library/results/2024/pdf/fy2024q2kessan1107.pdf",
  },
  {
    period: "fy2024-q3",
    debt: 10_979_846,
    equity: 10_159_405,
    source:
      "https://group.ntt/jp/ir/library/results/2024/pdf/fy2024q3kessan0207.pdf",
  },
  {
    period: "fy2024-q4",
    debt: 10_010_077,
    equity: 10_221_587,
    source:
      "https://group.ntt/jp/ir/library/results/2024/pdf/fy2024q4kessan0509.pdf",
  },
  {
    period: "fy2025-q1",
    debt: 12_765_902,
    equity: 9_404_710,
    source:
      "https://group.ntt/jp/ir/library/results/2025/pdf/fy2025q1kessan0806.pdf",
  },
  {
    period: "fy2025-q2",
    debt: 14_456_958,
    equity: 9_205_997,
    source:
      "https://group.ntt/jp/ir/library/results/2025/pdf/fy2025q2kessan1104.pdf",
  },
  {
    period: "fy2025-q3",
    debt: 13_126_300,
    equity: 9_510_083,
    source:
      "https://group.ntt/jp/ir/library/results/2025/pdf/fy2025q3kessan0205.pdf",
  },
  {
    period: "fy2025-q4",
    debt: 14_053_700,
    equity: 9_727_623,
    source:
      "https://group.ntt/jp/ir/library/results/2025/pdf/fy2025q4kessan0508.pdf",
  },
  {
    period: "fy2026-q1",
    debt: 14_803_000,
    equity: 9_858_080,
    source:
      "https://group.ntt/jp/ir/library/results/2026/pdf/fy2026q1kessan0806.pdf",
  },
  {
    period: "fy2026-q2",
    debt: 14_931_200,
    equity: 9_905_911,
    source:
      "https://group.ntt/jp/ir/library/results/2026/pdf/fy2026q2kessan1104.pdf",
  },
] as const;
