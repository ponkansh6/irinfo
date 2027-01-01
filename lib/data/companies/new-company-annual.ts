import { hitachiAdjustedOperatingAnnual } from "./hitachi-adjusted-annual";
import { buildAnnualFinancialSeries, type AnnualFinancialInput, type CompanyAnnualFinancials } from "./annual-financials";

export const necReports: [string, string][] = [
  ["2015年3月期", "https://jpn.nec.com/press/201604/images/2801-01-01.pdf"],
  ["2015年3月期有価証券報告書（第177期、設備投資の連結CF総額。EDINET S100505Bの転記）", "https://irbank.net/E01765/S100505B/cf"],
  ["2016・2017年3月期", "https://jpn.nec.com/press/201704/images/2701-01-01.pdf"],
  ["2018年3月期", "https://jpn.nec.com/press/201804/images/2701-01-01.pdf"],
  ["2019・2020年3月期", "https://jpn.nec.com/press/202005/images/1201-01-01.pdf"],
  ["2021・2022年3月期", "https://jpn.nec.com/press/202204/images/2801-01-01.pdf"],
  ["2023・2024年3月期", "https://jpn.nec.com/press/202404/images/2601-01-01.pdf"],
  ["2025・2026年3月期", "https://group.nec/assets/global/ja/about/ir/library/pdf/260428/2804-01-01.pdf"],
];
const necRows: readonly [number, number, number, number, number | null][] = [
  [2015, 2935517, 128084, 57302, 42461 + 8974],
  [2016, 2824833, 91418, 75923, 32522 + 8316],
  [2017, 2665035, 41838, 27310, 37201 + 7888],
  [2018, 2844447, 63850, 45870, 43253 + 10134],
  [2019, 2913446, 57780, 39675, 48929 + 11764],
  [2020, 3095234, 127609, 99967, 72825 + 16372],
  [2021, 2994023, 153759, 149606, 59307 + 11629],
  [2022, 3014095, 132525, 141277, 56949 + 14157],
  [2023, 3313018, 170447, 114500, 56391 + 21323],
  [2024, 3477262, 188012, 149521, 75176 + 24591],
  [2025, 3423431, 256497, 175183, 126410 + 24215],
  [2026, 3582733, 359913, 270228, 70325 + 21231],
];
const necInputs: AnnualFinancialInput[] = necRows.map(([year, revenue, income, attributableProfit, capex]) => ({ periodId: String(year), revenue, income, attributableProfit, capex }));
const necNote = "2015年3月期は日本基準、2016年3月期以降はIFRS。2016年3月期はIFRS移行時の比較値。";
const necDetails = necReports.map(([label, url]) => ({ label, url, retrievedAt: url.includes("irbank.net") ? "2027-01-01" : "2026-12-30", periods: label, tableName: url.includes("irbank.net") ? "連結キャッシュ・フロー計算書（有形・無形固定資産の取得支出）" : "連結損益計算書・連結キャッシュ・フロー計算書" }));
export const necAnnualFinancials: CompanyAnnualFinancials = {
  slug: "nec", revenueLabel: "売上収益", incomeLabel: "営業利益", note: necNote, retrievedAt: "2026-12-30", sourceName: "決算短信", reports: necReports, reportDetails: necDetails,
  ...buildAnnualFinancialSeries({ slug: "nec", endMonth: 3, inputs: necInputs, note: necNote, capexNote: "有形固定資産及び無形資産の取得支出。2015年3月期は第177期有価証券報告書の連結CF総額（有形42,461＋無形8,974百万円、取得日2027年1月1日）。", reports: necReports, reportDetails: necDetails, retrievedAt: "2026-12-30", sourceName: "決算短信" }),
};

// 売上収益と調整後営業利益は同一の短信6本の連結損益計算書から取得。
export const hitachiReports = hitachiAdjustedOperatingAnnual.reports;
const hitachiRows: readonly [number, number, number, number][] = [
  [2015, 9774930, 217482, 358141 + 128808], [2016, 10034305, 172155, 369494 + 116438],
  [2017, 9162264, 231261, 316116 + 101034], [2018, 9368614, 362988, 349388 + 90924],
  [2019, 9480619, 222546, 382351 + 89898], [2020, 8767263, 87596, 322894 + 98382],
  [2021, 8729196, 501613, 254750 + 118195], [2022, 10264602, 583470, 296968 + 142893],
  [2023, 10881150, 649124, 252638 + 157947], [2024, 9728716, 589896, 232874 + 152271],
  [2025, 9783370, 615724, 246847 + 144801], [2026, 10586781, 802368, 351790 + 146039],
];
const hitachiInputs: AnnualFinancialInput[] = hitachiRows.map(([year, revenue, attributableProfit, capex]) => ({ periodId: String(year), revenue, income: null, attributableProfit, capex }));
const hitachiNote = "IFRS連結。日立は売上収益から売上原価と販売費及び一般管理費を引いた額を調整後営業利益として公表しています。";
const hitachiDetails = hitachiReports.map(([label, url]) => ({ label, url, retrievedAt: "2026-12-30", periods: label, tableName: "連結損益計算書・連結キャッシュ・フロー計算書" }));
const hitachiSeries = buildAnnualFinancialSeries({ slug: "hitachi", endMonth: 3, inputs: hitachiInputs, note: hitachiNote, capexNote: "有形固定資産及び無形資産の取得支出。賃貸資産の取得は含まない。", reports: hitachiReports, reportDetails: hitachiDetails, retrievedAt: "2026-12-30", sourceName: "決算短信" });
const adjustedByYear = new Map(hitachiAdjustedOperatingAnnual.points.map((p) => [p.periodId, p.value]));
export const hitachiAnnualFinancials: CompanyAnnualFinancials = {
  slug: "hitachi", revenueLabel: "売上収益", incomeLabel: "営業利益", note: hitachiNote, retrievedAt: "2026-12-30", sourceName: "決算短信", reports: hitachiReports, reportDetails: hitachiDetails,
  ...hitachiSeries,
  operatingExpenses: {
    ...hitachiSeries.operatingExpenses,
    note: "売上収益 − 調整後営業利益で算出した売上原価と販売費及び一般管理費の合計です。その他の収益・費用は含みません。",
    points: hitachiSeries.operatingRevenue.points.map(({ periodId, label, value }) => {
      const adjusted = adjustedByYear.get(periodId);
      return { periodId, label, value: value == null || adjusted == null ? null : value - adjusted };
    }),
  },
};

export const fujitsuReports: [string, string][] = [
  ["2015・2016年3月期", "https://global.fujitsu/-/media/Project/Fujitsu/Fujitsu-HQ/ir/documents/Financial_Results/2015/FY/2015FY-Financial-Results-ja.pdf"],
  ["2017年3月期", "https://global.fujitsu/-/media/Project/Fujitsu/Fujitsu-HQ/ir/documents/Financial_Results/2016/FY/2016FY-Financial-Results-ja.pdf"],
  ["2018・2019年3月期", "https://global.fujitsu/-/media/Project/Fujitsu/Fujitsu-HQ/ir/documents/Financial_Results/2018/FY/2018FY-Financial-Results-ja.pdf"],
  ["2020・2021年3月期", "https://global.fujitsu/-/media/Project/Fujitsu/Fujitsu-HQ/ir/documents/Financial_Results/2020/FY/2020FY-Financial-Results-ja.pdf"],
  ["2022・2023年3月期", "https://global.fujitsu/-/media/Project/Fujitsu/Fujitsu-HQ/ir/documents/Financial_Results/2022/FY/2022FY-Financial-Results-ja.pdf"],
  ["2024年3月期（組替後）", "https://global.fujitsu/-/media/Project/Fujitsu/Fujitsu-HQ/ir/documents/Financial_Results/2024/FY/2024FY-Financial-Results-ja.pdf"],
  ["2025・2026年3月期", "https://global.fujitsu/-/media/Project/Fujitsu/Fujitsu-HQ/ir/documents/Financial_Results/FY2025/FY/2025FY-Financial-Results-ja.pdf"],
];
const fujitsuRows: readonly [number, number, number, number, number][] = [
  [2015, 4753210, 178628, 140024, 199109], [2016, 4739294, 120612, 86763, 189770],
  [2017, 4509694, 128861, 88489, 198497], [2018, 4098379, 182489, 169340, 135005],
  [2019, 3952437, 130227, 104562, 120637], [2020, 3857797, 211483, 160042, 132970],
  [2021, 3589702, 266324, 202700, 128771], [2022, 3586839, 219201, 182691, 143251],
  [2023, 3713767, 335614, 215182, 168098], [2024, 3476985, 149326, 254478, 195839],
  [2025, 3550116, 265089, 219807, 160898], [2026, 3502971, 348329, 449408, 108977],
];
const fujitsuInputs: AnnualFinancialInput[] = fujitsuRows.map(([year, revenue, income, attributableProfit, capex]) => ({ periodId: String(year), revenue, income, attributableProfit, capex }));
const fujitsuNote = "IFRS連結。2024年3月期以降の売上収益・営業利益はデバイスソリューションを除く継続事業、2023年3月期以前は公表時の連結範囲。親会社帰属利益とCFは非継続事業を含む。";
const fujitsuDetails = fujitsuReports.map(([label, url]) => ({ label, url, retrievedAt: "2026-12-30", periods: label, tableName: "連結損益計算書・連結キャッシュ・フロー計算書" }));
export const fujitsuAnnualFinancials: CompanyAnnualFinancials = {
  slug: "fujitsu", revenueLabel: "売上収益", incomeLabel: "営業利益", note: fujitsuNote, retrievedAt: "2026-12-30", sourceName: "決算短信", reports: fujitsuReports, reportDetails: fujitsuDetails,
  ...buildAnnualFinancialSeries({ slug: "fujitsu", endMonth: 3, inputs: fujitsuInputs, note: fujitsuNote, capexNote: "有形固定資産及び無形資産の取得支出。非継続事業を含む連結CF。", reports: fujitsuReports, reportDetails: fujitsuDetails, retrievedAt: "2026-12-30", sourceName: "決算短信" }),
};
