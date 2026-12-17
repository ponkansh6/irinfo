import { buildQuarterlyCompanySeries } from "@/lib/data/build-quarterly-company-series";
import type { SourceRef } from "@/lib/data/schema";

const retrievedAt = "2026-12-17";
const source = (label: string, url: string, date = retrievedAt): SourceRef => ({ label, url, retrievedAt: date, docType: "その他" });

type EbitdaConfig = {
  values: readonly number[];
  startYear: number;
  calendar: boolean;
  nttFiscal?: boolean;
  label: string;
  note: string;
  sources: readonly SourceRef[];
};

function makeSeries(config: EbitdaConfig) {
  const periods = config.values.map((value, index) => {
    const fiscalYear = config.startYear + Math.floor(index / 4);
    const quarter = (index % 4 + 1) as 1 | 2 | 3 | 4;
    return { periodId: `fy${fiscalYear}-q${quarter}`, fiscalYear, quarter, values: { ebitda: value } };
  });
  const yearLabel = (year: number) => (config.calendar || config.nttFiscal) ? `${year}年度` : `${year + 1}年3月期`;
  const last = periods[periods.length - 1];
  const yearGroups = [...new Set(periods.map((p) => p.fiscalYear))].map((year) => ({
    label: String((config.calendar || config.nttFiscal) ? year : year + 1),
    suffix: (config.calendar || config.nttFiscal) ? "年度" : "年3月期",
    startIndex: periods.findIndex((p) => p.fiscalYear === year),
    endIndex: periods.filter((p) => p.fiscalYear <= year).length,
  }));
  return buildQuarterlyCompanySeries({
    prefix: "", periods, displayPeriods: periods, labels: { ebitda: config.label },
    chart: { yearGroups, rangeLabel: `${yearLabel(config.startYear)}Q1〜${yearLabel(last.fiscalYear)}Q${last.quarter}`, latestNote: `${yearLabel(last.fiscalYear)}はQ${last.quarter}まで公表済み` },
    note: config.note, sources: config.sources,
    labelFor: (period) => `${yearLabel(period.fiscalYear)}Q${period.quarter}`,
  });
}

const rakutenSource = (period: string) => source(`楽天 ${period}決算短信`, `https://corp.rakuten.co.jp/investors/assets/doc/documents/${period}tanshin_J.pdf`, period === "25Q1" || period === "25Q3" ? "2026-12-18" : retrievedAt);
export const ebitdaSeries = {
  ntt: makeSeries({ startYear: 2024, calendar: false, nttFiscal: true, label: "EBITDA", values: [815300, 870300, 866900, 686800, 801400, 939200, 916800, 766000, 836200, 819500], note: "連結EBITDA。使用権資産の減価償却費を除き、固定資産売却・除却損と減損損失を加算。公表値は十億円単位。", sources: [source("NTT 2024年度決算補足資料", "https://group.ntt/en/ir/library/timely_disclosure/2025/pdf/008.pdf", "2026-12-18"), source("NTT 2026年度第2四半期決算補足資料", "https://group.ntt/jp/newsrelease/2026/11/04/pdf/261104ac.pdf")] }),
  rakuten: makeSeries({ startYear: 2024, calendar: true, label: "EBITDA", values: [52766, 66791, 92184, 114298, 79889, 103201, 118702, 134154, 108791, 115266, 123497], note: "連結Non-GAAP営業利益に減価償却費等を加算。Q2以降は決算短信の累計値の差から算出。", sources: ["25Q1", "25Q2", "25Q3", "25Q4", "26Q1", "26Q2", "26Q3"].map(rakutenSource) }),
  kddi: makeSeries({ startYear: 2024, calendar: false, label: "EBITDA（2026年3月期以降は調整後）", values: [445208, 462991, 458904, 434983, 431925, 469437, 475509, 470460, 488616, 494026], note: "2025年3月期は過年度訂正後のEBITDA、2026年3月期以降は調整後EBITDAです。定義が異なるため、2026年3月期Q1〜Q3の4期MAは両方の指標を含みます。", sources: [source("KDDI 2026年3月期第3四半期決算詳細資料（過年度訂正後）", "https://newsroom.kddi.com/ir-news/assets/2026/kddi_ir-1110_4384/kddi_260331_data_283t9g.pdf", "2026-12-18"), source("KDDI 2027年3月期第2四半期決算詳細資料", "https://www.kddi.com/content/dam/kddi-com/extlib/files/corporate/ir/library/presentation/2027/pdf/kddi_261106_data_sN7ynb.pdf")] }),
  softbank: makeSeries({ startYear: 2024, calendar: false, label: "調整後EBITDA", values: [460600, 475800, 435400, 381300, 471000, 494900, 458000, 395700, 508100, 557000], note: "連結営業利益に減価償却費及び償却費（固定資産除却損を含む）、株式報酬費用、その他の調整項目を加減。公表値は十億円単位。", sources: [source("ソフトバンク 2024年度決算データシート", "https://www.softbank.jp/corp/set/data/ir/documents/presentations/fy2024/results/pdf/sbkk_earnings_datasheet_pdf_20250508.pdf", "2026-12-18"), source("ソフトバンク 2026年度第2四半期決算データシート", "https://www.softbank.jp/corp/set/data/ir/documents/presentations/fy2026/results/pdf/sbkk_earnings_datasheet_pdf_20261109.pdf")] }),
} as const;
