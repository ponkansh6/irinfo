import type { Company, EarningsSummary } from "@/lib/data/schema";

const retrievedAt = "2026-12-30";
const period = { id: "fy2026-q2", fiscalYear: 2026, quarter: 2 as const, label: "2026年度 第2四半期（中間期）", isCumulative: true };

function entry(slug: string, name: string, ticker: string, officialIrUrl: string, url: string, value: number, previousValue: number, yoyPercent: number, income: [number, number, number] | null, profit: [number, number, number]) {
  return {
    company: { slug, name, ticker, officialIrUrl, updatedAt: retrievedAt },
    summary: {
      period,
      metrics: [
        { key: "operatingRevenue", label: "売上収益", value, previousValue, yoyPercent, unit: "百万円" as const, sourceUrl: url, retrievedAt },
        { key: "operatingIncome", label: "営業利益", value: income?.[0] ?? null, previousValue: income?.[1] ?? null, yoyPercent: income?.[2] ?? null, unit: "百万円" as const, sourceUrl: url, retrievedAt },
        { key: "netIncomeAttributableToOwners", label: "親会社帰属利益", value: profit[0], previousValue: profit[1], yoyPercent: profit[2], unit: "百万円" as const, sourceUrl: url, retrievedAt },
      ],
      sources: [{ label: "2027年3月期 第2四半期決算短信", url, retrievedAt, docType: "決算短信" as const }],
    },
  };
}

const baseSummaries: readonly { company: Company; summary: EarningsSummary }[] = [
  entry("hitachi", "株式会社日立製作所", "6501", "https://www.hitachi.com/ja-jp/ir/", "https://www.hitachi.com/content/dam/hitachi/global/ja_jp/press/files/2026/10/1028/2026_2Q.pdf", 5_614_028, 4_787_406, 17.3, null, [416_621, 472_862, -11.9]),
  entry("nec", "日本電気株式会社", "6701", "https://group.nec/global/ja/about/ir/", "https://group.nec/assets/global/ja/about/ir/library/pdf/202610/2810-01-01.pdf", 1_753_857, 1_569_779, 11.7, [146_154, 118_570, 23.3], [116_439, 72_830, 59.9]),
  entry("fujitsu", "富士通株式会社", "6702", "https://global.fujitsu/ja-jp/ir", "https://resources.global.fujitsu/prir/2026/10/2026Q2-Financial-Results-ja.pdf", 1_626_358, 1_566_542, 3.8, [107_602, 105_345, 2.1], [82_581, 262_002, -68.5]),
];

export const newCompanySummaries: readonly { company: Company; summary: EarningsSummary }[] = baseSummaries.map(({ company, summary }) => {
  const sourceUrl = summary.sources[0].url;
  if (company.slug === "hitachi") return {
    company,
    summary: {
      ...summary,
      metrics: [...summary.metrics, {
        key: "adjustedOperatingIncome", label: "調整後営業利益", value: 643260, previousValue: 508043, yoyPercent: 26.6,
        unit: "百万円" as const, sourceUrl, retrievedAt,
      }],
      // 2027年3月期 第2四半期決算短信「要約中間連結損益計算書」（百万円）の当期列。
      profitBreakdown: {
        basisKey: "adjustedOperatingIncome" as const,
        unit: "百万円" as const,
        sourceUrl,
        retrievedAt,
        operating: [
          { label: "売上原価", value: -3923051 },
          { label: "販売費及び一般管理費", value: -1047717 },
        ],
        attributable: [
          { label: "その他の収益", value: 2630, group: "その他の損益" },
          { label: "その他の費用", value: -21437, group: "その他の損益" },
          { label: "金融収益", value: 22940, group: "金融収支（利息込み）" },
          { label: "金融費用", value: -22536, group: "金融収支（利息込み）" },
          { label: "持分法による投資損益", value: 2633, group: "持分法損益" },
          { label: "受取利息", value: 16132, group: "金融収支（利息込み）" },
          { label: "支払利息", value: -13688, group: "金融収支（利息込み）" },
          { label: "法人所得税費用", value: -184635, group: "法人所得税費用" },
          { label: "非支配持分への利益配分", value: -28678, group: "非支配持分" },
        ],
      },
    },
  };
  const operating = company.slug === "nec"
    ? [{ label: "売上原価", value: -1165116 }, { label: "販売費及び一般管理費", value: -424224 }, { label: "その他の損益", value: -18363 }]
    : [{ label: "売上原価", value: -1078194 }, { label: "販売費及び一般管理費", value: -457652 }, { label: "その他の収益", value: 27298 }, { label: "その他の費用", value: -10208 }];
  const attributable = company.slug === "nec"
    ? [{ label: "金融収益", value: 9483 }, { label: "金融費用", value: -13809 }, { label: "持分法による投資利益", value: 370 }, { label: "法人所得税費用", value: -24538 }, { label: "非支配持分への利益配分", value: -1221 }]
    : [{ label: "金融収益", value: 9488 }, { label: "金融費用", value: -2255 }, { label: "持分法による投資利益", value: 3176 }, { label: "法人所得税費用", value: -33869 }, { label: "非支配持分への利益配分", value: -1561 }];
  return { company, summary: { ...summary, profitBreakdown: { unit: "百万円", sourceUrl, retrievedAt, operating, attributable } } };
});
