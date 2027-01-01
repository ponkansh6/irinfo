import { fujitsuFcf, hitachiFcf, kddiFcf, necFcf, nttFcf, rakutenFcf, softbankFcf, type CompanyFcf } from "./company-fcf";
import { necExpenseQuarterlySeries, necExpenseQuarterlyMovingAverageSeries } from "./nec-expense-quarterly";
import { fujitsuExpense, hitachiExpense } from "./new-company-expense-quarterly";
import { fujitsuEarningsAdjustment, hitachiEarningsAdjustment, necEarningsAdjustment } from "./new-company-earnings-adjustment";
import { hitachiAdjustedOperating, hitachiAdjustedOperatingComparison } from "./hitachi-adjusted-operating";
import { hitachiAdjustedOperatingAnnual } from "./hitachi-adjusted-annual";
import { newCompanySummaries } from "./new-company-summaries";
import { newCompanySegmentQuarterlySeries } from "./new-company-segment-quarterly";
import { newCompanyPresentations } from "./new-company-presentation";
import { newCompanySegmentViews } from "./new-company-segments";
import { hitachiAnnualFinancials, necAnnualFinancials, fujitsuAnnualFinancials } from "./new-company-annual";
import { hitachiEbitda, necEbitda, fujitsuEbitda } from "./new-company-ebitda";
import * as hitachi from "./hitachi-quarterly";
import * as nec from "./nec-quarterly";
import * as fujitsu from "./fujitsu-quarterly";
import { hitachiRatioBalances } from "./hitachi-balances";
import { necRatioBalances } from "./nec-balances";
import { fujitsuRatioBalances } from "./fujitsu-balances";
import { personnelHistory, softbankPersonnel, withPersonnel } from "./personnel";
import { annualFinancialsBySlug, type CompanyAnnualFinancials } from "./annual-financials";
import { ebitdaSeries } from "./ebitda";
import { softbankComparisonHistory } from "./softbank-quarterly";
import { kddiComparisonHistory } from "./kddi-quarterly";
import { nttComparisonHistory } from "./ntt-quarterly";
import { presentationComparison, type AnyPresentationComparison } from "@/lib/data/presentation-comparison";
import type {
  QuarterlySeries,
  FcfSeries,
  QuarterlyMovingAverageSeries,
  QuarterlyChartMovingAverageSeries,
  QuarterlyChartSeries,
  AnnualSeries,
  FcfMovingAveragePoint,
  NonGaapOperatingIncome,
} from "@/lib/data/quarterly";
import type { SourceRef } from "@/lib/data/schema";
import type { SegmentCompositionView } from "@/lib/data/segment-composition";
import { nttCompany, nttEarningsSummary, nttPresentation } from "./ntt";
import {
  nttQuarterlySeries,
  getFreeCashFlowSeries,
  nttQuarterlyMovingAverageSeries,
  getFreeCashFlowMovingAverageSeries,
  nttQuarterlyMovingAverageSources,
} from "./ntt-quarterly";
import { nttSegmentCompositionView } from "./ntt-segments";
import { selectMajorSegmentSeries } from "@/lib/data/segment-quarterly-selection";
import { segmentOverviews } from "./segment-overviews";
import {
  nttSegmentQuarterlySeries,
  nttSegmentQuarterlyMovingAverageSeries,
} from "./ntt-segment-quarterly";
import {
  nttCostQuarterlySeries,
  nttCostQuarterlyMovingAverageSeries,
} from "./ntt-cost-quarterly";
import { nttCapital, nttDebtSources } from "./ntt-capital";
import { buildCapitalChartSeries } from "./capital-chart";

import { rakutenCompany, rakutenEarningsSummary, rakutenPresentation } from "./rakuten";
import {
  rakutenQuarterlySeries,
  getRakutenFreeCashFlowSeries,
  rakutenQuarterlyMovingAverageSeries,
  getRakutenFreeCashFlowMovingAverageSeries,
  rakutenQuarterlyMovingAverageSources,
} from "./rakuten-quarterly";
import { rakutenSegmentCompositionView } from "./rakuten-segments";
import { rakutenPresentationComparison } from "./rakuten-presentation-comparison";
import {
  rakutenSegmentQuarterlySeries,
  rakutenSegmentQuarterlyMovingAverageSeries,
} from "./rakuten-segment-quarterly";
import {
  rakutenExpenseQuarterlySeries,
  rakutenExpenseQuarterlyMovingAverageSeries,
} from "./rakuten-expense-quarterly";
import { nttAdjustedInterestSeries, nttAdjustedInterestMovingAverageSeries, nttAdjustedInterestSources, rakutenAdjustedInterestSeries, rakutenAdjustedInterestMovingAverageSeries, rakutenAdjustedInterestSources } from "./earnings-adjustment-data";
import { rakutenCapital, rakutenDebtSources } from "./rakuten-capital";
import {
  nttEarningsAdjustmentQuarterlyData,
  rakutenEarningsAdjustmentQuarterlyData,
} from "./earnings-adjustment-data";

import { kddiCompany, kddiEarningsSummary, kddiPresentation } from "./kddi";
import {
  kddiQuarterlySeries,
  getKddiFreeCashFlowSeries,
  kddiQuarterlyMovingAverageSeries,
  getKddiFreeCashFlowMovingAverageSeries,
  kddiQuarterlyMovingAverageSources,
} from "./kddi-quarterly";
import { kddiSegmentCompositionView } from "./kddi-segments";
import {
  kddiSegmentQuarterlySeries,
  kddiSegmentQuarterlyMovingAverageSeries,
} from "./kddi-segment-quarterly";
import { kddiPresentationComparison } from "./kddi-presentation-comparison";
import { rakutenNonGaapOperatingIncome } from "./rakuten-nongaap-quarterly";
import { kddiAdjustedOperatingIncome } from "./kddi-adjusted-quarterly";
import {
  kddiExpenseQuarterlySeries,
  kddiExpenseQuarterlyMovingAverageSeries,
} from "./kddi-expense-quarterly";
import {
  kddiEarningsAdjustmentQuarterlyData,
  kddiAdjustedInterestSeries,
  kddiAdjustedInterestMovingAverageSeries,
  kddiAdjustedInterestSources,
} from "./kddi-earnings-adjustment";
import { kddiCapital, kddiDebtSources } from "./kddi-capital";

import { softbankCompany, softbankEarningsSummary, softbankPresentation } from "./softbank";
import {
  softbankQuarterlySeries,
  getSoftbankFreeCashFlowSeries,
  softbankQuarterlyMovingAverageSeries,
  getSoftbankFreeCashFlowMovingAverageSeries,
  softbankQuarterlyMovingAverageSources,
} from "./softbank-quarterly";
import { softbankSegmentCompositionView } from "./softbank-segments";
import {
  softbankSegmentQuarterlySeries,
  softbankSegmentQuarterlyMovingAverageSeries,
} from "./softbank-segment-quarterly";
import { softbankPresentationComparison } from "./softbank-presentation-comparison";
import {
  softbankExpenseQuarterlySeries,
  softbankExpenseQuarterlyMovingAverageSeries,
} from "./softbank-expense-quarterly";
import {
  softbankEarningsAdjustmentQuarterlyData,
  softbankAdjustedInterestSeries,
  softbankAdjustedInterestMovingAverageSeries,
  softbankAdjustedInterestSources,
} from "./softbank-earnings-adjustment";
import { softbankCapital, softbankDebtSources } from "./softbank-capital";

const nttCapitalCharts = buildCapitalChartSeries(nttCapital, {
  company: "NTT",
  periodSuffix: "年度",
  rangeLabel: "2024年度Q1〜2026年度Q2",
  latestNote: "2026年度はQ2まで公表済み",
  debtNote: "2025年度Q2までは銀行連結前の連結有利子負債で、カード事業などを含みます。2025年度Q3以降は金融事業を除く有利子負債です。2025年度Q3は連結有利子負債から資料記載の金融事業分を差し引いた参考値、2025年度Q4以降は会社公表値です。2025年度Q4・2026年度Q1は事業運営体制変更を反映して再分類した参考値です。",
  equityNote: "連結貸借対照表の株主資本合計です。金融事業を含みます。",
  additionalSources: nttDebtSources,
});
const rakutenCapitalCharts = buildCapitalChartSeries(rakutenCapital, {
  company: "楽天グループ",
  periodSuffix: "年12月期",
  rangeLabel: "2024年12月期Q1〜2026年12月期Q3",
  latestNote: "2026年12月期はQ3まで公表済み",
  debtNote:
    "社債及び借入金のみを使った参考値です。証券・カード・銀行事業の借入金等は除外しています。会社公表の非金融事業総有利子負債（リース負債を含む）とは範囲が異なります。",
  equityNote: "連結貸借対照表の親会社所有者帰属持分です。金融事業を含みます。",
  additionalSources: rakutenDebtSources,
});
const softbankCapitalCharts = buildCapitalChartSeries(softbankCapital, {
  company: "ソフトバンク",
  periodSuffix: "年3月期",
  rangeLabel: "2024年度Q1〜2026年度Q2",
  latestNote: "2026年度はQ2まで公表済み",
  debtLabel: "有利子負債（LINEヤフーグループ、PayPay等除く）",
  debtNote:
    "決算データシートの「ソフトバンク（LINEヤフーグループ、PayPay等除く）」有利子負債です。原資料は十億円単位のため、百万円換算値は十億円未満が丸められています。リース負債・債権流動化・社債・銀行ローン等を含みます。",
  equityNote: "連結貸借対照表の親会社の所有者に帰属する持分合計です。金融事業を含みます。",
  additionalSources: softbankDebtSources,
  retrievedAt: "2026-12-16",
});
const kddiCapitalCharts = buildCapitalChartSeries(kddiCapital, {
  company: "KDDI",
  periodSuffix: "年3月期",
  rangeLabel: "2024年度Q1〜2026年度Q2",
  latestNote: "2026年度はQ2まで公表済み",
  debtLabel: "有利子負債（金融事業を除く）",
  debtNote:
    "決算詳細資料のauフィナンシャルホールディングスを除く連結ベースの有利子負債残高です。",
  equityNote:
    "連結貸借対照表の親会社の所有者に帰属する持分合計です。金融事業を含みます。訂正対象期は過年度訂正後の値です。",
  additionalSources: kddiDebtSources,
  retrievedAt: "2026-12-16",
});
export type CompanyPageEntry = {
  fiscalStart: 1 | 4 | 7 | 10;
  comparisonHistory?: () => {
    metrics: readonly QuarterlyMovingAverageSeries<string>[];
    cash: readonly FcfMovingAveragePoint<string>[];
    operatingExpenses?: typeof hitachiExpense.comparisonExpenses;
    adjustedOperatingIncome?: {
      label: string;
      movingAverage: QuarterlyChartMovingAverageSeries<string>;
      sources: readonly SourceRef[];
    };
  };
  slug: string;
  company: typeof nttCompany;
  period: typeof nttEarningsSummary.period;
  summary: typeof nttEarningsSummary;
  presentation: typeof nttPresentation;
  comparison: AnyPresentationComparison;
  earnings: {
    annualFinancials: CompanyAnnualFinancials;
    quarterlySeries: readonly QuarterlySeries<string>[];
    adjustedOperating?: { series: readonly QuarterlyChartSeries<string>[]; movingAverageSeries: readonly QuarterlyChartMovingAverageSeries<string>[] };
    adjustedOperatingAnnual?: AnnualSeries;
    ebitda: (typeof ebitdaSeries)[keyof typeof ebitdaSeries];
    nonGaapOperatingIncome?: NonGaapOperatingIncome;
    fcfSeries: FcfSeries<string>;
    quarterlyMovingAverageSeries: readonly QuarterlyMovingAverageSeries<string>[];
    segmentQuarterlySeries?: readonly QuarterlyChartSeries<string>[];
    segmentQuarterlyMovingAverageSeries?: readonly QuarterlyChartMovingAverageSeries<string>[];
    expenseQuarterlySeries?: readonly QuarterlyChartSeries<string>[];
    expenseQuarterlyMovingAverageSeries?: readonly QuarterlyChartMovingAverageSeries<string>[];
    earningsAdjustmentQuarterlySeries?: readonly QuarterlyChartSeries<string>[];
    capitalQuarterlySeries?: readonly QuarterlyChartSeries<string>[];
    capitalSources?: readonly SourceRef[];
    capitalContext?: {
      heading: string;
      warning: string;
      methodology: string;
    };
    earningsAdjustmentQuarterlyMovingAverageSeries?: readonly QuarterlyChartMovingAverageSeries<string>[];
    earningsAdjustmentSources?: readonly SourceRef[];
    earningsAdjustmentQuarterlyContext?: {
      heading: string;
      warning: string;
      methodology: string;
    };
    expenseQuarterlyContext?: {
      heading: string;
      warning?: string;
      methodology?: string;
    };
    segmentQuarterlyContext?: {
      heading: string;
      warning?: string;
      methodology?: string;
    };
    fcfMovingAveragePoints: readonly FcfMovingAveragePoint<string>[];
    companyFcf: CompanyFcf;
    movingAverageSources: readonly SourceRef[];
    segmentComposition: SegmentCompositionView<string>;
    description: {
      periodRange: string;
      methodology: string;
    };
  };
};

const sbPersonnel = softbankPersonnel(softbankExpenseQuarterlySeries[0].chart);
const kddiPersonnel: QuarterlyChartSeries = {
  key: "kddi-expense-personnel",
  label: "人件費",
  points: [],
  unit: "百万円",
  chart: kddiExpenseQuarterlySeries[0].chart,
  latestNote: "",
  note: personnelHistory.kddi.note,
  annual: personnelHistory.kddi,
};

const newCompanyPersonnel = (slug: "hitachi" | "nec" | "fujitsu", chart: QuarterlyChartSeries["chart"]): QuarterlyChartSeries => ({
  key: `${slug}-expense-personnel`,
  label: "人件費",
  points: [],
  unit: "百万円",
  chart,
  latestNote: "",
  note: personnelHistory[slug].note,
  annual: personnelHistory[slug],
});


// 事業別利益は最新構成期の売上高10%以上の区分だけを表示する（構成比・表は全区分を保持）。
const majorSegments = <
  S extends { key: string; points: readonly { periodId: string; value: number | null }[] },
  M extends { key: string; points: readonly { periodId: string; value: number | null }[] },
>(
  slug: string,
  composition: SegmentCompositionView<string>,
  keyMap: Readonly<Record<string, string>>,
  standalone: readonly S[],
  movingAverage: readonly M[],
) =>
  selectMajorSegmentSeries({
    slug,
    composition: {
      periodId: composition.periods[1].periodId,
      segments: composition.periods[1].segments,
      totals: { revenue: composition.periods[1].totals.revenue },
    },
    keyMap,
    standalone,
    movingAverage,
  });
// 事業概要注釈は表示対象の単独系列コピーにだけ付け、対象期が最新構成期と一致しない原稿は失敗させる。
const withSegmentOverviews = <S extends { key: string }>(
  composition: SegmentCompositionView<string>,
  standalone: readonly S[],
): readonly (S & { segmentOverview: NonNullable<QuarterlyChartSeries<string>["segmentOverview"]> })[] => {
  const current = composition.periods[1];
  return standalone.map((series) => {
    const overview = segmentOverviews[series.key];
    if (!overview) throw new Error(`事業概要原稿がありません: ${series.key}`);
    if (overview.periodId !== current.periodId || overview.periodLabel !== current.periodLabel) {
      throw new Error(`事業概要の対象期が最新構成期と一致しません: ${series.key} ${overview.periodId} != ${current.periodId}`);
    }
    return { ...series, segmentOverview: overview };
  });
};
const nttMajorSegments = majorSegments("ntt", nttSegmentCompositionView,
  { ict: "totalIct", global: "globalSolutions", regional: "regionalCommunications", other: "other" },
  nttSegmentQuarterlySeries, nttSegmentQuarterlyMovingAverageSeries);
const rakutenMajorSegments = majorSegments("rakuten", rakutenSegmentCompositionView,
  { internetService: "internetService", fintech: "fintech", mobile: "mobile" },
  rakutenSegmentQuarterlySeries, rakutenSegmentQuarterlyMovingAverageSeries);

export const companyPageEntries: readonly CompanyPageEntry[] = [
  {
    slug: nttCompany.slug,
    fiscalStart: 4,
    comparisonHistory: nttComparisonHistory,
    company: nttCompany,
    period: nttEarningsSummary.period,
    summary: nttEarningsSummary,
    presentation: nttPresentation,
    comparison: presentationComparison,
    earnings: {
      annualFinancials: annualFinancialsBySlug.ntt!,
      quarterlySeries: nttQuarterlySeries,
      ebitda: ebitdaSeries.ntt,
      fcfSeries: getFreeCashFlowSeries(),
      companyFcf: nttFcf,
      quarterlyMovingAverageSeries: nttQuarterlyMovingAverageSeries,
      segmentQuarterlySeries: withSegmentOverviews(nttSegmentCompositionView, nttMajorSegments.standalone),
      segmentQuarterlyMovingAverageSeries: nttMajorSegments.movingAverage,
      expenseQuarterlySeries: withPersonnel(nttCostQuarterlySeries, personnelHistory.ntt),
      expenseQuarterlyMovingAverageSeries: nttCostQuarterlyMovingAverageSeries,
      earningsAdjustmentQuarterlySeries: [...nttEarningsAdjustmentQuarterlyData.quarterlySeries, ...nttAdjustedInterestSeries],
      earningsAdjustmentQuarterlyMovingAverageSeries: [...nttEarningsAdjustmentQuarterlyData.movingAverageSeries, ...nttAdjustedInterestMovingAverageSeries],
      earningsAdjustmentSources: [...nttEarningsAdjustmentQuarterlyData.sources, ...nttAdjustedInterestSources],
      capitalQuarterlySeries: nttCapitalCharts.series,
      capitalSources: nttCapitalCharts.sources,
      capitalContext: {
        heading: "投下資本の内訳",
        warning: "有利子負債は2025年度Q2まで銀行連結前（カード事業などを含む）、Q3以降は金融事業を除く値です。自己資本は全期間で金融事業を含みます。",
        methodology:
          "いずれも四半期末残高です。有利子負債は2025年度Q2まで銀行連結前の連結貸借対照表の短期・長期借入債務合計、2025年度Q3以降は金融事業を除く残高です。2025年度Q3は連結有利子負債から資料記載の金融事業額を差し引いた参考値です。2025年度Q4以降は会社公表値で、2025年度Q4と2026年度Q1は事業運営体制変更を反映した再分類参考値です。自己資本は金融事業を含む連結貸借対照表の株主資本合計です。",
      },
      earningsAdjustmentQuarterlyContext: {
        heading: "純金融費用・法人税等の四半期推移",
        warning: "調整後支払利息は営業CF調整の支払利息から推定リース負債金利を控除した参考値です。",
        methodology: "純金融費用（金融費用−金融収益）は費用超過を正、収益超過を負とし、法人税等は費用を正、税還付・戻入を負として表示します。調整後支払利息も費用を正として表示します。調整後支払利息は非金融事業の現金支払利息の実績ではありません。リース金利は有価証券報告書の年額を4等分し、2026年度は2025年度額を仮置きしています。金融事業を含む連結CF項目に基づきます。",
      },
      expenseQuarterlyContext: {
        heading: "営業費用",
      },
      segmentQuarterlyContext: {
        heading: "セグメント別営業利益（売上高10%以上）",
        methodology:
          "対象は最新構成期（2026年度第2四半期累計）で連結営業収益の10%以上を占めるセグメントです。セグメント利益は営業利益で、Q1は累計値、Q2以降は累計値の差分から単独四半期値を算出しています。10%未満のその他は構成比にのみ表示します。",
      },
      fcfMovingAveragePoints: getFreeCashFlowMovingAverageSeries(),
      movingAverageSources: nttQuarterlyMovingAverageSources,
      segmentComposition: nttSegmentCompositionView,
      description: {
        periodRange: "対象期間は2024年度Q1〜2026年度Q2です。",
        methodology: "損益・営業費用・セグメント利益はQ1が累計値、Q2以降は直前四半期までの累計値との差です。",
      },
    },
  },
  {
    slug: rakutenCompany.slug,
    fiscalStart: 1,
    company: rakutenCompany,
    period: rakutenEarningsSummary.period,
    summary: rakutenEarningsSummary,
    presentation: rakutenPresentation,
    comparison: rakutenPresentationComparison,
    earnings: {
      annualFinancials: annualFinancialsBySlug.rakuten!,
      quarterlySeries: rakutenQuarterlySeries,
      ebitda: ebitdaSeries.rakuten,
      nonGaapOperatingIncome: rakutenNonGaapOperatingIncome,
      fcfSeries: getRakutenFreeCashFlowSeries(),
      companyFcf: rakutenFcf,
      quarterlyMovingAverageSeries: rakutenQuarterlyMovingAverageSeries,
      segmentQuarterlySeries: withSegmentOverviews(rakutenSegmentCompositionView, rakutenMajorSegments.standalone),
      segmentQuarterlyMovingAverageSeries: rakutenMajorSegments.movingAverage,
      expenseQuarterlySeries: withPersonnel(rakutenExpenseQuarterlySeries, personnelHistory.rakuten),
      expenseQuarterlyMovingAverageSeries: rakutenExpenseQuarterlyMovingAverageSeries,
      earningsAdjustmentQuarterlySeries: [...rakutenEarningsAdjustmentQuarterlyData.quarterlySeries, ...rakutenAdjustedInterestSeries],
      earningsAdjustmentQuarterlyMovingAverageSeries: [...rakutenEarningsAdjustmentQuarterlyData.movingAverageSeries, ...rakutenAdjustedInterestMovingAverageSeries],
      earningsAdjustmentSources: [...rakutenEarningsAdjustmentQuarterlyData.sources, ...rakutenAdjustedInterestSources],
      capitalQuarterlySeries: rakutenCapitalCharts.series,
      capitalSources: rakutenCapitalCharts.sources,
      capitalContext: {
        heading: "投下資本の内訳",
        warning: "有利子負債は金融事業を除く参考値です。自己資本は金融事業を含む連結値です。いずれも四半期末残高です。",
        methodology:
          "有利子負債は連結貸借対照表の社債及び借入金のみを使用した参考値です。証券・カード・銀行事業の借入金、銀行預金、リース負債等を含まず、会社公表の非金融事業総有利子負債（社債及び借入金＋リース負債）とは範囲が異なります。自己資本は金融事業を含む連結貸借対照表の親会社所有者帰属持分です。単位は百万円です。",
      },
      earningsAdjustmentQuarterlyContext: {
        heading: "純金融費用・法人税等の四半期推移",
        warning: "調整後支払利息は支払利息からLyft関連金利と推定リース負債金利を控除した参考値です。",
        methodology: "純金融費用（金融費用−金融収益）は費用超過を正、収益超過を負とし、法人税等は費用を正、税還付・戻入を負として表示します。調整後支払利息も費用を正として表示します。調整後支払利息は非金融事業の現金支払利息の実績ではありません。リース金利は年額を4等分し、2026年は2025年額を仮置きしています。Lyft関連金利は2026年を0と仮定しています。",
      },
      expenseQuarterlyContext: {
        heading: "営業費用",
        methodology: "費用は正の値で表示します。欠損を含む4期MAは表示しません。",
      },
      segmentQuarterlyContext: {
        heading: "セグメント別Non-GAAP営業利益（セグメント売上収益合計の10%以上）",
        warning:
          "FY25はAI費用配賦を遡及修正しています。FY26のポイント事業の一部移管はFY25に反映されていないため、年度をまたぐ比較に注意してください。",
        methodology:
          "対象は最新構成期（2026年12月期第3四半期累計）で、内部取引等を含むセグメント売上収益合計の10%以上を占めるセグメントです（外部顧客売上高に対する比率ではありません）。公式データシートに記載された四半期単独値を使用しています。非IFRS指標のセグメント損益で、累計差分は行っていません。FY26Q3のインターネットサービスは丸めにより決算短信と1百万円差があり、データシート値を採用しています。",
      },
      fcfMovingAveragePoints: getRakutenFreeCashFlowMovingAverageSeries(),
      movingAverageSources: rakutenQuarterlyMovingAverageSources,
      segmentComposition: rakutenSegmentCompositionView,
      description: {
        periodRange: "対象期間は2024年12月期Q1〜2026年12月期Q3です。",
        methodology: "損益・営業費用はQ1が累計値、Q2以降は直前四半期までの累計値との差です。セグメント損益は公式データシートの四半期単独値です。",
      },
    },
  },
  {
    slug: kddiCompany.slug,
    fiscalStart: 4,
    comparisonHistory: kddiComparisonHistory,
    company: kddiCompany,
    period: kddiEarningsSummary.period,
    summary: kddiEarningsSummary,
    presentation: kddiPresentation,
    comparison: kddiPresentationComparison,
    earnings: {
      annualFinancials: annualFinancialsBySlug.kddi!,
      quarterlySeries: kddiQuarterlySeries,
      ebitda: ebitdaSeries.kddi,
      nonGaapOperatingIncome: kddiAdjustedOperatingIncome,
      fcfSeries: getKddiFreeCashFlowSeries(),
      companyFcf: kddiFcf,
      quarterlyMovingAverageSeries: kddiQuarterlyMovingAverageSeries,
      segmentQuarterlySeries: withSegmentOverviews(kddiSegmentCompositionView, kddiSegmentQuarterlySeries),
      segmentQuarterlyMovingAverageSeries: kddiSegmentQuarterlyMovingAverageSeries,
      expenseQuarterlySeries: [...kddiExpenseQuarterlySeries, kddiPersonnel],
      expenseQuarterlyMovingAverageSeries: kddiExpenseQuarterlyMovingAverageSeries,
      expenseQuarterlyContext: {
        heading: "営業費用",
        methodology:
          "売上原価と販売費及び一般管理費は費用として正の値で表示します。Q1は累計値、Q2以降は累計値の差分です。",
      },
      earningsAdjustmentQuarterlySeries: [...kddiEarningsAdjustmentQuarterlyData.quarterlySeries, ...kddiAdjustedInterestSeries],
      earningsAdjustmentQuarterlyMovingAverageSeries: [...kddiEarningsAdjustmentQuarterlyData.movingAverageSeries, ...kddiAdjustedInterestMovingAverageSeries],
      earningsAdjustmentSources: [...kddiEarningsAdjustmentQuarterlyData.sources, ...kddiAdjustedInterestSources],
      earningsAdjustmentQuarterlyContext: {
        heading: "純金融費用・法人税等の四半期推移",
        warning: "調整後支払利息は営業CF調整の支払利息から推定リース負債金利を控除した参考値です。",
        methodology:
          "純金融費用（金融費用−金融収益）は費用超過を正、収益超過を負とし、法人税等は費用を正、税還付・戻入を負として表示します。調整後支払利息も費用を正として表示します。調整後支払利息は営業CF調整項目の支払利息から推定したリース負債金利を控除した推計値です。四半期のリース金利は有価証券報告書の年額を4等分し、2026年度は2025年度の年額を仮置きしています。金融事業を含む連結CF項目に基づく推計で、非金融事業の現金支払利息の実績ではありません。訂正対象期は訂正後値を採用しています。",
      },
      capitalQuarterlySeries: kddiCapitalCharts.series,
      capitalSources: kddiCapitalCharts.sources,
      capitalContext: {
        heading: "投下資本の内訳",
        warning:
          "有利子負債はauフィナンシャルホールディングスを除く値です。自己資本は金融事業を含む連結値です。いずれも四半期末残高です。",
        methodology:
          "いずれも四半期末残高です。有利子負債は決算詳細資料のauフィナンシャルホールディングスを除く連結ベースの有利子負債残高です。自己資本は金融事業を含む連結貸借対照表の親会社の所有者に帰属する持分合計で、2026年3月31日公表の過年度訂正の対象期は訂正後値を採用しています。",
      },
      segmentQuarterlyContext: {
        heading: "セグメント別調整後営業利益（売上高10%以上）",
        warning:
          "2026年度から報告セグメントがテレコムコア・パーソナルグロース・ビジネスグロースに再編されています。2025年度は組替後の値で、第3・第4四半期は監査前の参考値です。それ以前は旧区分のため表示していません。",
        methodology:
          "対象は最新構成期（2026年度第2四半期累計）で連結売上高の10%以上を占めるセグメントです。セグメント利益は調整後営業利益ベースで、営業利益そのものではありません。値は決算詳細資料の四半期単独値です。",
      },
      fcfMovingAveragePoints: getKddiFreeCashFlowMovingAverageSeries(),
      movingAverageSources: kddiQuarterlyMovingAverageSources,
      segmentComposition: kddiSegmentCompositionView,
      description: {
        periodRange: "対象期間は2024年度Q1〜2026年度Q2です。",
        methodology:
          "損益はQ1が累計値、Q2以降は直前四半期までの累計値との差です。営業費用は売上原価と販売費及び一般管理費を費用として正の値で表示し、純金融費用（金融費用−金融収益）と法人税等も費用を正とし、投下資本は四半期末残高です。2026年3月31日公表の過年度訂正の対象期は訂正版・訂正後の比較情報を採用しています。",
      },
    },
  },
  {
    slug: softbankCompany.slug,
    fiscalStart: 4,
    comparisonHistory: softbankComparisonHistory,
    company: softbankCompany,
    period: softbankEarningsSummary.period,
    summary: softbankEarningsSummary,
    presentation: softbankPresentation,
    comparison: softbankPresentationComparison,
    earnings: {
      annualFinancials: annualFinancialsBySlug.softbank!,
      quarterlySeries: softbankQuarterlySeries,
      ebitda: ebitdaSeries.softbank,
      fcfSeries: getSoftbankFreeCashFlowSeries(),
      companyFcf: softbankFcf,
      quarterlyMovingAverageSeries: softbankQuarterlyMovingAverageSeries,
      segmentQuarterlySeries: withSegmentOverviews(softbankSegmentCompositionView, softbankSegmentQuarterlySeries),
      segmentQuarterlyMovingAverageSeries: softbankSegmentQuarterlyMovingAverageSeries,
      expenseQuarterlySeries: withPersonnel([...softbankExpenseQuarterlySeries, ...sbPersonnel.series], personnelHistory.softbank),
      expenseQuarterlyMovingAverageSeries: [...softbankExpenseQuarterlyMovingAverageSeries, ...sbPersonnel.movingAverageSeries],
      expenseQuarterlyContext: {
        heading: "営業費用",
        methodology:
          "売上原価と販売費及び一般管理費は費用として正の値で表示します。Q1は累計値、Q2以降は累計値の差分です。",
      },
      earningsAdjustmentQuarterlySeries: [...softbankEarningsAdjustmentQuarterlyData.quarterlySeries, ...softbankAdjustedInterestSeries],
      earningsAdjustmentQuarterlyMovingAverageSeries: [...softbankEarningsAdjustmentQuarterlyData.movingAverageSeries, ...softbankAdjustedInterestMovingAverageSeries],
      earningsAdjustmentSources: [...softbankEarningsAdjustmentQuarterlyData.sources, ...softbankAdjustedInterestSources],
      earningsAdjustmentQuarterlyContext: {
        heading: "純金融費用・法人税等の四半期推移",
        warning: "調整後支払利息は現金支払額（利息の支払額）から推定リース負債金利を控除した参考値です。",
        methodology:
          "純金融費用（金融費用−金融収益）は費用超過を正、収益超過を負とし、法人税等は費用を正、税還付・戻入を負として表示します。調整後支払利息も費用を正として表示します。調整後支払利息は連結CFの利息の支払額（現金支払額）から推定したリース負債金利を控除した推計値で、金融費用の支払利息そのものではありません。四半期のリース金利は有価証券報告書の年額を4等分し、2026年度は2025年度の年額を仮置きしています。金融事業を含む連結CF項目に基づきます。",
      },
      capitalQuarterlySeries: softbankCapitalCharts.series,
      capitalSources: softbankCapitalCharts.sources,
      capitalContext: {
        heading: "投下資本の内訳",
        warning:
          "有利子負債はLINEヤフーグループ、PayPay等を除く十億円単位の公表値を百万円換算した値です。自己資本は金融事業を含む連結値です。いずれも四半期末残高です。",
        methodology:
          "いずれも四半期末残高です。有利子負債は決算データシートの「ソフトバンク（LINEヤフーグループ、PayPay等除く）」の十億円単位の公表値を百万円換算した値で、原資料は十億円単位のため十億円未満が丸められています。範囲にはリース負債・債権流動化・社債・銀行ローン等を含みます。自己資本は金融事業を含む連結貸借対照表の親会社の所有者に帰属する持分合計です。",
      },
      segmentQuarterlyContext: {
        heading: "セグメント別営業利益（売上高10%以上）",
        methodology:
          "対象は最新構成期（2026年度第2四半期累計）で連結売上高の10%以上を占めるセグメントです。セグメント利益は営業利益で、各年度の累計値の差分から単独四半期値を算出しています。過去期は翌年同期決算短信の前年同期比較値（遡及修正後）を採用しています。",
      },
      fcfMovingAveragePoints: getSoftbankFreeCashFlowMovingAverageSeries(),
      movingAverageSources: softbankQuarterlyMovingAverageSources,
      segmentComposition: softbankSegmentCompositionView,
      description: {
        periodRange: "対象期間は2024年度Q1〜2026年度Q2です。",
        methodology:
          "損益はQ1が累計値、Q2以降は直前四半期までの累計値との差です。営業費用は売上原価と販売費及び一般管理費を費用として正の値で表示し、純金融費用（金融費用−金融収益）と法人税等も費用を正とし、調整後支払利息は現金支払額ベースの推計、投下資本は四半期末残高（有利子負債は十億円単位公表値の百万円換算）です。FCFは営業活動によるCFから有形固定資産及び無形資産の取得支出を差し引いた値で、会社公表のフリー・キャッシュ・フロー（営業CF＋投資CF）とは定義が異なります。",
      },
    },
  },
  ...(["hitachi", "nec", "fujitsu"] as const).map((slug): CompanyPageEntry => {
    const { company, summary } = newCompanySummaries.find((item) => item.company.slug === slug)!;
    const data = slug === "hitachi"
      ? { quarterly: hitachi.hitachiQuarterlySeries, average: hitachi.hitachiQuarterlyMovingAverageSeries, comparison: hitachi.hitachiComparisonMovingAverageSeries, fcf: hitachi.hitachiFcfSeries, fcfAverage: hitachi.hitachiFcfMovingAverage, comparisonFcf: hitachi.hitachiComparisonFcfMovingAverage, records: hitachi.hitachiCumulativeRecords, annual: hitachiAnnualFinancials, ebitda: hitachiEbitda }
      : slug === "nec"
        ? { quarterly: nec.necQuarterlySeries, average: nec.necQuarterlyMovingAverageSeries, comparison: nec.necComparisonMovingAverageSeries, fcf: nec.necFcfSeries, fcfAverage: nec.necFcfMovingAverage, comparisonFcf: nec.necComparisonFcfMovingAverage, records: nec.necCumulativeRecords, annual: necAnnualFinancials, ebitda: necEbitda }
        : { quarterly: fujitsu.fujitsuQuarterlySeries, average: fujitsu.fujitsuQuarterlyMovingAverageSeries, comparison: fujitsu.fujitsuComparisonMovingAverageSeries, fcf: fujitsu.fujitsuFcfSeries, fcfAverage: fujitsu.fujitsuFcfMovingAverage, comparisonFcf: fujitsu.fujitsuComparisonFcfMovingAverage, records: fujitsu.fujitsuCumulativeRecords, annual: fujitsuAnnualFinancials, ebitda: fujitsuEbitda };
    const historySources = [...new Map(data.records.filter((record) => record.periodId.startsWith("fy2023-")).map(({ source }) => [source.url, source])).values()];
    const segmentKeyMap: Record<string, string> = slug === "hitachi"
      ? { digital: "digital", energy: "energy", mobility: "mobility", industry: "connective", other: "other", corporate: "corporate" }
      : slug === "nec"
        ? { itServices: "itServices", socialInfrastructure: "socialInfrastructure", other: "other", corporate: "adjustments" }
        : { services: "services", hardware: "hardware", ubiquitous: "ubiquitous", corporate: "corporate" };
    const major = majorSegments(slug, newCompanySegmentViews[slug], segmentKeyMap,
      newCompanySegmentQuarterlySeries[slug].series, newCompanySegmentQuarterlySeries[slug].movingAverageSeries);
    const companyFcf: CompanyFcf = slug === "hitachi" ? hitachiFcf : slug === "nec" ? necFcf : fujitsuFcf;
    const balanceRecords = slug === "hitachi" ? hitachiRatioBalances : slug === "nec" ? necRatioBalances : fujitsuRatioBalances;
    const balanceNote = slug === "hitachi" ? "連結財政状態計算書の短期借入金・償還期長期債務・長期債務の合計。その他の金融負債に含まれるリース負債は含みません。" : slug === "nec" ? "連結財政状態計算書の社債・借入金とリース負債の流動・非流動の合計。" : "連結財政状態計算書の借入金及びリース負債の流動・非流動の合計。2026年3月期末は企業結合の暫定会計確定を反映しています。";
    const capital = balanceRecords.length ? buildCapitalChartSeries(balanceRecords.filter(({ period }) => period >= "fy2024-q1").map((record) => ({ period: record.period, debt: record.debt, equity: record.equity, source: record.sources[0].url })), {
      company: company.name, periodSuffix: "年度", rangeLabel: "2024年度Q1〜2026年度Q2", latestNote: "2026年度はQ2まで公表済み", debtLabel: "有利子負債", debtNote: balanceNote, equityNote: "親会社所有者帰属持分の期末残高。", retrievedAt: "2026-12-30",
    }) : undefined;
    return {
      slug, fiscalStart: 4, company, period: summary.period, summary,
      presentation: newCompanyPresentations[slug].presentation, comparison: newCompanyPresentations[slug].comparison,
      comparisonHistory: () => ({
        metrics: data.comparison,
        cash: data.comparisonFcf,
        ...(slug === "hitachi"
          ? {
              operatingExpenses: hitachiExpense.comparisonExpenses,
              adjustedOperatingIncome: {
                label: hitachiAdjustedOperatingComparison.movingAverageSeries[0].label,
                movingAverage: hitachiAdjustedOperatingComparison.movingAverageSeries[0],
                sources: hitachiAdjustedOperatingComparison.series[0].sources ?? [],
              },
            }
          : {}),
      }),
      earnings: { annualFinancials: data.annual, quarterlySeries: data.quarterly, adjustedOperating: slug === "hitachi" ? hitachiAdjustedOperating : undefined, adjustedOperatingAnnual: slug === "hitachi" ? hitachiAdjustedOperatingAnnual : undefined, ebitda: data.ebitda,
        segmentQuarterlySeries: withSegmentOverviews(newCompanySegmentViews[slug], major.standalone),
        segmentQuarterlyMovingAverageSeries: major.movingAverage,
        segmentQuarterlyContext: {
          heading: slug === "hitachi"
            ? "セグメント別Adjusted EBITA（売上高10%以上）"
            : slug === "nec"
              ? "セグメント別調整後・Non-GAAP営業利益（売上高10%以上）"
              : "セグメント別調整後営業利益（売上高10%以上）",
          warning: slug === "nec" ? "NECはFY24・FY25が調整後営業利益、FY26がNon-GAAP営業利益です。4期MAは2025年度Q4まで2025年度セグメント・調整後、2026年度Q1からは2026年度セグメント・Non-GAAPの組替値で計算し、区切りと基準名を示します。" : slug === "hitachi" ? "日立のデジタルシステム＆サービスとコネクティブインダストリーズは2026年度期首の事業移管で範囲が変わります。4期MAは2025年度Q3まで移管前、Q4からは移管後の事業範囲で計算し、区切りと範囲名を示します。" : undefined,
          methodology: slug === "hitachi"
            ? "対象は最新構成期（2026年度第2四半期累計）で連結売上収益の10%以上を占めるセグメントです。Adjusted EBITAは、調整後営業利益に企業買収で生じた無形資産等の償却費を足し戻した指標です。会社公表のAdjusted EBITAを2024年度Q1〜2026年度Q2で表示し、10%未満のその他・全社及び消去は構成比にのみ表示します。"
            : slug === "nec"
              ? "対象は最新構成期（2026年度第2四半期累計）で連結売上収益の10%以上を占めるセグメントです。FY24・FY25の調整後営業利益（新セグメント組替値）とFY26のNon-GAAP営業利益を資料記載値どおり表示し、4期MAの先頭は2023年度の組替値、直近は2025年度の新基準組替値を計算専用に使います。10%未満のその他・調整額は構成比にのみ表示します。"
              : "対象は最新構成期（2026年度第2四半期累計）で連結売上収益の10%以上を占めるセグメントです。継続事業の調整後営業利益を2024年度Q1〜2026年度Q2で表示し、10%未満のユビキタスソリューション・消去・全社は構成比にのみ表示します。",
        },
        expenseQuarterlySeries: slug === "nec"
          ? [...necExpenseQuarterlySeries, newCompanyPersonnel(slug, necExpenseQuarterlySeries[0].chart)]
          : slug === "hitachi"
            ? [...hitachiExpense.series, newCompanyPersonnel(slug, hitachiExpense.series[0].chart)]
            : [...fujitsuExpense.series, newCompanyPersonnel(slug, fujitsuExpense.series[0].chart)],
        expenseQuarterlyMovingAverageSeries: slug === "nec" ? necExpenseQuarterlyMovingAverageSeries : slug === "hitachi" ? hitachiExpense.movingAverageSeries : fujitsuExpense.movingAverageSeries,
        expenseQuarterlyContext: {
          heading: "営業費用",
          methodology: slug === "hitachi"
            ? "売上原価と販売費及び一般管理費は連結損益計算書の独立開示値で、費用として正の値で表示します。Q1は累計値、Q2以降は累計値の差分です。その他の収益・費用は調整後営業利益の後に反映されます。人件費は年額のみで年間指標に表示します。"
            : slug === "fujitsu"
              ? "継続事業の売上原価と販売費及び一般管理費を費用として正の値で表示します。Q1は累計値、Q2以降は累計値の差分です。2023年度Q1〜Q3は継続事業の内訳が開示されていないため、4期MAは2024年度Q4から表示します。人件費は年額のみで年間指標に表示します。"
              : "売上原価（売上収益−売上総利益）と販売費及び一般管理費を費用として正の値で表示します。Q1は累計値、Q2以降は累計値の差分です。人件費は年額のみで年間指標に表示します。",
        },
        earningsAdjustmentQuarterlySeries: (slug === "hitachi" ? hitachiEarningsAdjustment : slug === "nec" ? necEarningsAdjustment : fujitsuEarningsAdjustment).quarterlySeries,
        earningsAdjustmentQuarterlyMovingAverageSeries: (slug === "hitachi" ? hitachiEarningsAdjustment : slug === "nec" ? necEarningsAdjustment : fujitsuEarningsAdjustment).movingAverageSeries,
        earningsAdjustmentSources: (slug === "hitachi" ? hitachiEarningsAdjustment : slug === "nec" ? necEarningsAdjustment : fujitsuEarningsAdjustment).sources,
        earningsAdjustmentQuarterlyContext: {
          heading: "純金融費用・法人税等の四半期推移",
          warning: slug === "hitachi" ? "利息込みの純額です。持分法損益と非支配持分は含みません。" : "持分法損益と非支配持分は含みません。",
          methodology: slug === "hitachi"
            ? "純金融費用は金融費用と支払利息の合計から金融収益と受取利息の合計を引いた値で、費用超過を正、収益超過を負とし、法人税等は費用を正、戻入を負として表示します。日立は短信で利息を別掲するため、他社と揃えて利息込みで算出します。Q1は累計値、Q2以降は累計値の差分です。持分法損益と非支配持分は含みません。"
            : slug === "fujitsu"
              ? "継続事業の純金融費用（金融費用−金融収益）は費用超過を正、収益超過を負とし、法人税等は費用を正、戻入を負として表示します。Q1は累計値、Q2以降は累計値の差分です。2023年度Q1〜Q3は継続事業の内訳が開示されていないため、4期MAは2024年度Q4から表示します。持分法損益と非支配持分は含みません。"
              : "純金融費用（金融費用−金融収益）は費用超過を正、収益超過を負とし、法人税等は費用を正、戻入を負として表示します。Q1は累計値、Q2以降は累計値の差分です。持分法損益と非支配持分は含みません。",
        },
        fcfSeries: data.fcf, companyFcf, quarterlyMovingAverageSeries: data.average, fcfMovingAveragePoints: data.fcfAverage,
        capitalQuarterlySeries: capital?.series, capitalSources: capital?.sources,
        capitalContext: capital ? { heading: "投下資本の内訳", warning: "いずれも四半期末の連結残高です。", methodology: balanceNote } : undefined,
        movingAverageSources: historySources, segmentComposition: newCompanySegmentViews[slug],
        description: { periodRange: "対象期間は2024年度Q1〜2026年度Q2です。", methodology: slug === "fujitsu" ? "損益は累計値の差です。売上・営業利益は継続事業、親会社帰属利益とCFは非継続事業を含みます。2023年度の組替後の一部は億円単位の公表値です。" : slug === "hitachi" ? "損益は累計値の差です。日立は売上収益から売上原価と販売費及び一般管理費を引いた額を調整後営業利益として公表しています。その他の収益・費用は、この後に反映されます。" : "損益は累計値の差です。EBITDAは会社定義に基づく算出値です。" },
      },
    };
  }),
];
