import { buildQuarterlyCompanySeries } from "../build-quarterly-company-series";
import type { AnnualPersonnel, AnnualReportDetail, QuarterlyChartSeries } from "../quarterly";

const RETRIEVED_AT = "2026-12-28";

function annual(
  endMonth: 3 | 12,
  amounts: (number | null)[],
  note: string,
  reports: [string, string][],
): AnnualPersonnel {
  const reportDetails: AnnualReportDetail[] = reports.map(([label, url]) => ({
    label,
    url,
    retrievedAt: RETRIEVED_AT,
    periods: label,
    tableName: "連結損益計算書",
  }));
  return {
    note, reports, retrievedAt: RETRIEVED_AT, sourceName: "有価証券報告書", reportDetails,
    points: amounts.map((amount, index) => {
      const year = (endMonth === 3 ? 2015 : 2014) + index;
      return { periodId: String(year), label: `${year}年${endMonth}月期`, value: amount === null ? null : -amount };
    }),
  };
}

// 各有価証券報告書の当期・比較期。取得日 2026-12-28、百万円。
export const personnelHistory = {
  ntt: annual(
    3,
    [2280200, 2299700, 2276800, 2408300, 2391617, 2428484, 2461410, 2566127, 2768711, 2935465, 3098603, 3214887],
    "連結人件費。2018年3月期までは米国基準の億円表示を百万円に換算。2019年3月期からIFRS。",
    [
      ["2015年3月期", "https://group.ntt/jp/ir/library/yuho/2014/pdf/30yuho.pdf"],
      ["2016年3月期", "https://group.ntt/jp/ir/library/yuho/2015/pdf/31yuho.pdf"],
      ["2017年3月期", "https://group.ntt/jp/ir/library/yuho/2016/pdf/32yuho.pdf"],
      ["2018年3月期", "https://group.ntt/jp/ir/library/yuho/2017/pdf/33yuho.pdf"],
      ["2020年3月期", "https://group.ntt/jp/ir/library/yuho/2019/pdf/35yuho.pdf"],
      ["2022年3月期", "https://group.ntt/jp/ir/library/yuho/2021/pdf/37yuho_2.pdf"],
      ["2024年3月期", "https://group.ntt/jp/ir/library/yuho/2023/pdf/39yuho.pdf"],
      ["2026年3月期", "https://group.ntt/jp/ir/library/yuho/2025/pdf/41yuho.pdf"],
    ],
  ),
  rakuten: annual(
    12,
    [108898, 133919, 145116, 160310, 176373, 206144, 236092, 267847, 337722, 357901, 365118, 380873],
    "連結の従業員給付費用。",
    [
      ["2015年12月期", "https://corp.rakuten.co.jp/investors/assets/doc/documents/dai19_yuho.pdf"],
      ["2017年12月期", "https://corp.rakuten.co.jp/investors/assets/doc/documents/dai21_yuho.pdf"],
      ["2019年12月期", "https://corp.rakuten.co.jp/investors/assets/doc/documents/dai23_yuho.pdf"],
      ["2021年12月期", "https://corp.rakuten.co.jp/investors/assets/doc/documents/dai25_yuho.pdf"],
      ["2023年12月期", "https://corp.rakuten.co.jp/investors/assets/doc/documents/dai27_yuho.pdf"],
      ["2025年12月期", "https://corp.rakuten.co.jp/investors/assets/doc/documents/dai29_yuho.pdf"],
    ],
  ),
  kddi: annual(
    3,
    [356326, 377085, 390686, 402269, 422979, 438814, 450831, 461176, 468597, 524194, 569520, 586981],
    "連結の売上原価と販管費に含まれる人件費。",
    [
      ["2016年3月期", "https://media3.kddi.com/extlib/files/corporate/ir/library/yuka_shoken/pdf/yuho_2016_B4REos.pdf"],
      ["2018年3月期", "https://media3.kddi.com/extlib/files/corporate/ir/library/yuka_shoken/pdf/yuho_2018_Wp6Fo3.pdf"],
      ["2020年3月期", "https://media3.kddi.com/extlib/files/corporate/ir/library/yuka_shoken/pdf/yuho_2020_s56AXu.pdf"],
      ["2022年3月期", "https://www.kddi.com/content/dam/kddi-com/extlib/files/corporate/ir/library/yuka_shoken/pdf/yuho_2022_4q.pdf"],
      ["2024年3月期", "https://www.kddi.com/content/dam/kddi-com/extlib/files/corporate/ir/library/yuka_shoken/pdf/yuho_2024_4q.pdf"],
      ["2026年3月期", "https://www.kddi.com/content/dam/kddi-com/extlib/files/corporate/ir/library/yuka_shoken/pdf/yuho_2026_c1bt2n.pdf"],
    ],
  ),
  softbank: annual(
    3,
    [null, 175735, 182711, 197445, 312400, 320169, 365396, 468273, 501133, 540092, 549011, 581904],
    "連結全体の従業員および役員に対する給付費用。2015年3月期は連結値を確認できず空欄。2019年3月期は翌期の比較値を使用。",
    [
      ["2016・2017年3月期（上場時有価証券届出書）", "https://f.irbank.net/pdf/E04426/etc/S100EJ15.pdf"],
      ["2019年3月期", "https://www.softbank.jp/corp/set/data/ir/documents/security_reports/pdf/sbkk_fy2018_security_reports.pdf"],
      ["2020年3月期", "https://www.softbank.jp/corp/set/data/ir/documents/security_reports/pdf/sbkk_fy2019_security_reports.pdf"],
      ["2022年3月期", "https://www.softbank.jp/corp/set/data/ir/documents/security_reports/pdf/sbkk_fy2021_security_reports.pdf"],
      ["2024年3月期", "https://www.softbank.jp/corp/set/data/ir/documents/security_reports/pdf/sbkk_fy2023_security_reports.pdf"],
      ["2026年3月期", "https://www.softbank.jp/corp/set/data/ir/documents/security_reports/pdf/sbkk_fy2025_security_reports.pdf"],
    ],
  ),
};

export function withPersonnel(series: readonly QuarterlyChartSeries[], annual: AnnualPersonnel) {
  return series.map(item => item.key.endsWith("-personnel") ? { ...item, annual } : item);
}

// FY23〜FY26 Q2。データシートの十億円表示を百万円に換算。
const amounts = [57300, 60500, 57400, 75100, 61800, 67000, 61100, 83400,
  65200, 68100, 65200, 85600, 71500, 73500];
const periods = amounts.map((amount, index) => {
  const fiscalYear = 2023 + Math.floor(index / 4);
  const quarter = (index % 4 + 1) as 1 | 2 | 3 | 4;
  return { periodId: `fy${fiscalYear}-q${quarter}`, fiscalYear, quarter, values: { personnel: -amount } };
});

export function softbankPersonnel(chart: QuarterlyChartSeries["chart"]) {
  return buildQuarterlyCompanySeries({
    prefix: "softbank-expense-",
    periods,
    displayPeriods: periods.slice(4),
    labels: { personnel: "人件費" },
    chart,
    note: "メディア・EC事業とファイナンス事業を除く。長期は連結全体。",
    labelFor: ({ fiscalYear, quarter }) => `${fiscalYear + 1}年3月期 Q${quarter}`,
    sources: [
      { label: "2024年度 決算データシート（3ページ）", url: "https://www.softbank.jp/corp/set/data/ir/documents/presentations/fy2024/results/pdf/sbkk_earnings_datasheet_pdf_20250508.pdf", retrievedAt: "2026-12-28", docType: "決算説明資料" },
      { label: "2026年度 第2四半期決算データシート（3ページ）", url: "https://www.softbank.jp/corp/set/data/ir/documents/presentations/fy2026/results/pdf/sbkk_earnings_datasheet_pdf_20261109.pdf", retrievedAt: "2026-12-28", docType: "決算説明資料" },
    ],
  });
}
