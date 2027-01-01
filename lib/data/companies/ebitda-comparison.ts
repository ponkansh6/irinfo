import { ebitdaSeries } from "./ebitda";
import { rakutenNonGaapOperatingIncome } from "./rakuten-nongaap-quarterly";
import type { SourceRef } from "@/lib/data/schema";
import { fujitsuEbitdaHistory, hitachiEbitdaHistory, necEbitdaHistory } from "./new-company-ebitda";

type Slug = keyof typeof ebitdaSeries | "hitachi" | "nec" | "fujitsu";
type Point = { periodId: string; value: number };
const ref = (label: string, url: string): SourceRef => ({ label, url, retrievedAt: "2026-12-18", docType: "その他" });
const periods = (values: readonly number[], start = 2023): Point[] => values.map((value, i) => ({ periodId: `fy${start + Math.floor(i / 4)}-q${i % 4 + 1}`, value }));
const kddiHistory = ref("KDDI 決算詳細資料（過年度訂正）", "https://www2.jpx.co.jp/disc/94330/140120260330593444.pdf");
const nttHistory = ref("NTT 2024年度決算補足資料", "https://group.ntt/en/ir/library/timely_disclosure/2025/pdf/008.pdf");
const softbankHistory = ref("ソフトバンク 2024年度決算データシート", "https://www.softbank.jp/corp/set/data/ir/documents/presentations/fy2024/results/pdf/sbkk_earnings_datasheet_pdf_20250508.pdf");
const rakutenHistory = ["24Q1", "24Q2", "24Q3", "24Q4", "23Q1", "23Q2", "23Q3", "23Q4"].map((p) => ref(`楽天 ${p} 決算短信`, `https://corp.rakuten.co.jp/investors/assets/doc/documents/${p}tanshin_J.pdf`));
const history = {
  ntt: [838500, 834700, 898500, 846500],
  rakuten: [3500, 33636, 35582, 75460],
  kddi: [435514, 463841, 460343, 305401],
  softbank: [430900, 459700, 418400, 358600],
} as const;
const rakutenPriorNonGaap = [-68968, -39442, -41049, -3582];
// ソフトバンクは調整後EBITDA調整表の億円単位の累計値。各年度内で差分をとる。
const softbankCumulative = [1891, 3781, 5749, 7691, 1899, 3742, 5662, 7700, 1913, 3871, 5878, 8059, 2055, 4181];
const softbankDepreciation = softbankCumulative.map((value, i) => (value - (i % 4 ? softbankCumulative[i - 1] : 0)) * 100);
const depreciation = {
  ntt: [348300, 350000, 357700, 376800, 370600, 379100, 378700, 389200, 387300, 389400, 396300, 409100, 398600, 401700],
  kddi: [169147, 170170, 172551, 172535, 170902, 170692, 169934, 170466, 171131, 171102, 171711, 172335, 173053, 172769],
  softbank: softbankDepreciation,
} as const;
const softbankReports = ["fy2024/pdf/sbkk_financial_report_20240806.pdf", "fy2024/pdf/sbkk_financial_report_20241108.pdf", "fy2024/pdf/sbkk_financial_report_20250210.pdf", "fy2024/pdf/sbkk_financial_report_20250508.pdf", "fy2025/pdf/sbkk_financial_report_20250805.pdf", "fy2025/pdf/sbkk_financial_report_20251105.pdf", "fy2025/pdf/sbkk_financial_report_20260209.pdf", "fy2025/pdf/sbkk_financial_report_20260511.pdf", "fy2026/pdf/sbkk_financial_report_20260804.pdf", "fy2026/pdf/sbkk_financial_report_20261109.pdf"].map((path) => ref(`ソフトバンク 決算短信 ${path.split("_").at(-1)?.replace(".pdf", "")}`, `https://www.softbank.jp/corp/set/data/ir/documents/financial_reports/${path}`));

function averages(points: readonly Point[]) {
  return points.map((point, i) => ({ periodId: point.periodId, value: i < 3 ? null : points.slice(i - 3, i + 1).reduce((sum, p) => sum + p.value, 0) / 4 }));
}
export function ebitdaComparison(slug: Slug) {
  if (slug === "hitachi" || slug === "nec" || slug === "fujitsu") {
    const data = slug === "hitachi" ? hitachiEbitdaHistory : slug === "nec" ? necEbitdaHistory : fujitsuEbitdaHistory;
    const start = slug === "fujitsu" ? 2024 : 2023;
    if (slug === "fujitsu") {
      // 基準期（fy2023-q4終点）だけ、継続事業の通期合計（営業利益149,326＋償却費132,327
      // ＝281,653百万円、2024年度有価証券報告書145頁）を4で割った窓平均を使う。
      // 四半期単独値ではなく、fy2024-q1〜q3終点は継続事業の四半期内訳が確認できていないため欠測。
      const annualSource = { label: "富士通 2024年度有価証券報告書（第125期、145頁セグメント情報・継続事業）", url: "https://global.fujitsu/-/media/Project/Fujitsu/Fujitsu-HQ/ir/documents/secreport/125/125-Securities-Report-ja.pdf#page=145", retrievedAt: "2027-01-01", docType: "その他" as const };
      return {
        ebitda: { points: [{ periodId: "fy2023-q4", value: 281_653 / 4 }, ...averages(periods(data.ebitda, start))], sources: [...data.sources, annualSource] },
        depreciation: { points: [{ periodId: "fy2023-q4", value: 132_327 / 4 }, ...averages(periods(data.depreciation, start))], sources: [...data.sources, annualSource] },
      };
    }
    return {
      ebitda: { points: averages(periods(data.ebitda, start)), sources: data.sources },
      depreciation: { points: averages(periods(data.depreciation, start)), sources: data.sources },
    };
  }
  const current = ebitdaSeries[slug].series[0];
  const ebitda = [...periods(history[slug]), ...current.points.map((p) => ({ periodId: p.periodId, value: p.value! }))];
  const nonGaap = [...rakutenPriorNonGaap, ...rakutenNonGaapOperatingIncome.points.map((p) => p.value!)];
  const da = slug === "rakuten" ? ebitda.map((p, i) => ({ ...p, value: p.value - nonGaap[i] })) : periods(depreciation[slug]);
  const historicalSource = slug === "ntt" ? [nttHistory] : slug === "kddi" ? [kddiHistory] : slug === "softbank" ? [softbankHistory] : rakutenHistory;
  return {
    ebitda: { points: averages(ebitda), sources: [...historicalSource, ...(current.sources ?? [])] },
    depreciation: { points: averages(da), sources: [...historicalSource, ...(current.sources ?? []), ...(slug === "rakuten" ? rakutenNonGaapOperatingIncome.sources : slug === "softbank" ? softbankReports : [])] },
  };
}
