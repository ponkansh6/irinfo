import type { AnnualSeries } from "@/lib/data/quarterly";

// 日立の会社公表「調整後営業利益」の通期値（比較と企業ページの年間指標で共用）。共通営業利益には使用しない。
// 各決算短信「連結損益計算書」（単位：百万円）の調整後営業利益行。取得日2026-12-30。
const reports: [string, string][] = [
  ["2015・2016年3月期", "https://www.hitachi.com/content/dam/hitachi/global/ja_jp/press/articles/2016/05/0513/2015_An_00j_all.pdf"],
  ["2017・2018年3月期", "https://www.hitachi.com/content/dam/hitachi/global/ja_jp/press/articles/2018/04/0427/2017_An.pdf"],
  ["2019・2020年3月期", "https://www.hitachi.com/content/dam/hitachi/global/ja_jp/press/articles/2020/05/0529/2019_An.pdf"],
  ["2021・2022年3月期", "https://www.hitachi.com/content/dam/hitachi/global/ja_jp/press/articles/2022/04/0428/2021_An.pdf"],
  ["2023・2024年3月期", "https://www.hitachi.com/content/dam/hitachi/global/ja_jp/press/articles/2024/04/0426/2023_An.pdf"],
  ["2025・2026年3月期", "https://www.hitachi.com/content/dam/hitachi/global/ja_jp/press/files/2026/04/0427/2025_An.pdf"],
];
const values: Record<number, number> = {
  2015: 641325, 2016: 634869, 2017: 587309, 2018: 714630,
  2019: 754976, 2020: 661883, 2021: 495180, 2022: 738236,
  2023: 748144, 2024: 755816, 2025: 971606, 2026: 1199275,
};
export const hitachiAdjustedOperatingAnnual: AnnualSeries = {
  points: Object.entries(values).map(([year, value]) => ({
    periodId: year,
    label: `${year}年3月期`,
    value,
  })),
  note: "会社公表の調整後営業利益（売上収益から売上原価と販売費及び一般管理費を控除した指標）です。他社の営業利益とは定義が異なります。各決算短信の連結損益計算書（百万円）の値で、組替注記はありません。",
  reports,
  retrievedAt: "2026-12-30",
  sourceName: "決算短信",
  reportDetails: reports.map(([label, url]) => ({
    label, url, retrievedAt: "2026-12-30", periods: label, tableName: "連結損益計算書（調整後営業利益）",
  })),
};
