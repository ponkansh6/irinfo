import { buildSegmentComposition, type SegmentCompositionView } from "@/lib/data/segment-composition";
import { newCompanySummaries } from "./new-company-summaries";

type Slug = "hitachi" | "nec" | "fujitsu";
type Segment = { key: string; label: string; revenue: number; operatingIncome: number };
type Pair = readonly [readonly Segment[], readonly Segment[]];
const segment = (key: string, label: string, revenue: number, operatingIncome: number): Segment => ({ key, label, revenue, operatingIncome });
const rows: Record<Slug, Pair> = {
  hitachi: [
    [segment("digital", "デジタルシステム＆サービス", 1327546, 189584), segment("energy", "エナジー", 1408925, 172722), segment("mobility", "モビリティ", 585344, 40747), segment("industry", "コネクティブインダストリーズ", 1316857, 155036), segment("other", "その他", 129737, 12623), segment("corporate", "全社及び消去", 18997, -8909)],
    [segment("digital", "デジタルシステム＆サービス", 1449741, 211520), segment("energy", "エナジー", 1862775, 274894), segment("mobility", "モビリティ", 692256, 55876), segment("industry", "コネクティブインダストリーズ", 1475316, 178419), segment("other", "その他", 122962, 14050), segment("corporate", "全社及び消去", 10978, -35108)],
  ],
  nec: [
    [segment("itServices", "ITサービス", 1214943, 123251), segment("socialInfrastructure", "社会インフラ", 296409, 13765), segment("other", "その他", 58427, 430), segment("corporate", "調整額", 0, -9957)],
    [segment("itServices", "ITサービス", 1330501, 160373), segment("socialInfrastructure", "社会インフラ", 356529, 36372), segment("other", "その他", 66827, 5355), segment("corporate", "調整額", 0, -13802)],
  ],
  fujitsu: [
    [segment("services", "サービスソリューション", 1051028, 119622), segment("hardware", "ハードウェアソリューション", 388029, 12525), segment("ubiquitous", "ユビキタスソリューション", 113189, 21744), segment("corporate", "消去・全社", 14296, -32564)],
    [segment("services", "サービスソリューション", 1126606, 133769), segment("hardware", "ハードウェアソリューション", 397069, 4503), segment("ubiquitous", "ユビキタスソリューション", 89766, 13410), segment("corporate", "消去・全社", 12917, -37721)],
  ],
};
const definitions: Record<Slug, string> = { hitachi: "Adjusted EBITA", nec: "Non-GAAP営業利益", fujitsu: "調整後営業利益" };
function make(slug: Slug): SegmentCompositionView<string> {
  const source = newCompanySummaries.find(({ company }) => company.slug === slug)!.summary.sources[0];
  const periods = rows[slug].map((segments, index) => ({
    periodId: `fy202${index + 5}-q2`, periodLabel: `202${index + 5}年度 第2四半期（中間期累計）`, segments,
    totals: { revenue: segments.reduce((sum, item) => sum + item.revenue, 0), segmentProfit: segments.reduce((sum, item) => sum + item.operatingIncome, 0) },
    source, note: "当期の決算短信の比較欄に掲載された前年同期と当期。",
  }));
  return buildSegmentComposition({ unit: "百万円", periods: [periods[0], periods[1]] }, "売上収益", definitions[slug],
    { labels: { revenue: "外部顧客売上収益", profit: definitions[slug], revenueTotal: "外部顧客合計", profitTotal: `${definitions[slug]}合計`, comparisonPhrase: "2025年度第2四半期と2026年度第2四半期" },
      notes: { revenueNote: "売上収益は外部顧客への売上を使用。利益は各社のセグメント指標で、全社費用・調整額を含みます。" } },
    slug === "nec" ? "2026年度のセグメント再編を前年同期にも反映した値。" : slug === "hitachi" ? "産業分野SI事業の移管を前年同期にも反映した値。セグメント損益はAdjusted EBITA。" : "セグメント損益は調整後営業利益。",
  );
}
export const newCompanySegmentViews: Record<Slug, SegmentCompositionView<string>> = { hitachi: make("hitachi"), nec: make("nec"), fujitsu: make("fujitsu") };
