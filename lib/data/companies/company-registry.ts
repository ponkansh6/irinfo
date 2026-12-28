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
  FcfMovingAveragePoint,
  FcfFinancialAdjustmentScope,
  NonGaapOperatingIncome,
} from "@/lib/data/quarterly";
import type { SourceRef } from "@/lib/data/schema";
import type {
  KddiSegmentKey,
  RakutenSegmentKey,
  SegmentCompositionView,
  SegmentKey,
  SoftbankSegmentKey,
} from "@/lib/data/segment-composition";
import { nttCompany, nttEarningsSummary, nttPresentation } from "./ntt";
import {
  nttQuarterlySeries,
  getFreeCashFlowSeries,
  nttQuarterlyMovingAverageSeries,
  getFreeCashFlowMovingAverageSeries,
  getNttReceivablesBankAdjustedFreeCashFlowMovingAverageSeries,
  nttQuarterlyMovingAverageSources,
} from "./ntt-quarterly";
import { nttSegmentCompositionView } from "./ntt-segments";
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
  getRakutenReceivablesFinancialAdjustedFreeCashFlowMovingAverageSeries,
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
  kddiExpenseHistory,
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
  softbankExpenseHistory,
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
  rangeLabel: "2025年3月期Q1〜2027年3月期Q2",
  latestNote: "2027年3月期はQ2まで公表済み",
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
  rangeLabel: "2025年3月期Q1〜2027年3月期Q2",
  latestNote: "2027年3月期はQ2まで公表済み",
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
  // Signed single-quarter amounts before the company chart's display window.
  comparisonInputs?: Partial<Record<"incomeTax" | "costOfSales" | "sga", ReadonlyMap<string, number>>>;
  comparisonHistory?: () => {
    metrics: readonly QuarterlyMovingAverageSeries<string>[];
    cash: readonly FcfMovingAveragePoint<string>[];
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
    fcfFinancialAdjustedMovingAveragePoints?: readonly FcfMovingAveragePoint<string>[];
    fcfReceivablesFinancialAdjustedMovingAveragePoints?: readonly FcfMovingAveragePoint<string>[];
    fcfFinancialAdjustmentScope?: FcfFinancialAdjustmentScope;
    movingAverageSources: readonly SourceRef[];
    segmentComposition: SegmentCompositionView<SegmentKey | RakutenSegmentKey | KddiSegmentKey | SoftbankSegmentKey>;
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

export const companyPageEntries: readonly CompanyPageEntry[] = [
  {
    slug: nttCompany.slug,
    fiscalStart: 4,
    comparisonHistory: nttComparisonHistory,
    comparisonInputs: {
      incomeTax: nttEarningsAdjustmentQuarterlyData.incomeTaxHistory,
    },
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
      quarterlyMovingAverageSeries: nttQuarterlyMovingAverageSeries,
      segmentQuarterlySeries: nttSegmentQuarterlySeries,
      segmentQuarterlyMovingAverageSeries: nttSegmentQuarterlyMovingAverageSeries,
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
        heading: "金融収益費用・法人税等の四半期推移",
        warning: "調整後支払利息は営業CF調整の支払利息から推定リース負債金利を控除した参考値です。",
        methodology: "金融収益・費用と法人税等は帰属利益への符号付き寄与額です。調整後支払利息は非金融事業の現金支払利息の実績ではありません。リース金利は有価証券報告書の年額を4等分し、2026年度は2025年度額を仮置きしています。金融事業を含む連結CF項目に基づきます。",
      },
      expenseQuarterlyContext: {
        heading: "営業費用",
      },
      segmentQuarterlyContext: {
        heading: "セグメント別営業利益",
      },
      fcfMovingAveragePoints: getFreeCashFlowMovingAverageSeries(),
      fcfFinancialAdjustedMovingAveragePoints:
        getNttReceivablesBankAdjustedFreeCashFlowMovingAverageSeries(),
      fcfFinancialAdjustmentScope: "receivables-bank-items",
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
      quarterlyMovingAverageSeries: rakutenQuarterlyMovingAverageSeries,
      segmentQuarterlySeries: rakutenSegmentQuarterlySeries,
      segmentQuarterlyMovingAverageSeries: rakutenSegmentQuarterlyMovingAverageSeries,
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
        heading: "金融収益費用・法人税等の四半期推移",
        warning: "調整後支払利息は支払利息からLyft関連金利と推定リース負債金利を控除した参考値です。",
        methodology: "金融収益・費用と法人税等は帰属利益への符号付き寄与額です。調整後支払利息は非金融事業の現金支払利息の実績ではありません。リース金利は年額を4等分し、2026年は2025年額を仮置きしています。Lyft関連金利は2026年を0と仮定しています。",
      },
      expenseQuarterlyContext: {
        heading: "営業費用",
        methodology: "費用は負値で表示します。欠損を含む4期MAは表示しません。",
      },
      segmentQuarterlyContext: {
        heading: "セグメント別Non-GAAP営業利益",
        warning:
          "FY25はAI費用配賦を遡及修正しています。FY26のポイント事業の一部移管はFY25に反映されていないため、年度をまたぐ比較に注意してください。",
        methodology:
          "公式データシートに記載された四半期単独値を使用しています。非IFRS指標のセグメント損益で、累計差分は行っていません。FY26Q3のインターネットサービスは丸めにより決算短信と1百万円差があり、データシート値を採用しています。",
      },
      fcfMovingAveragePoints: getRakutenFreeCashFlowMovingAverageSeries(),
      fcfReceivablesFinancialAdjustedMovingAveragePoints:
        getRakutenReceivablesFinancialAdjustedFreeCashFlowMovingAverageSeries(),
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
    comparisonInputs: {
      incomeTax: kddiEarningsAdjustmentQuarterlyData.incomeTaxHistory,
      ...kddiExpenseHistory,
    },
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
      quarterlyMovingAverageSeries: kddiQuarterlyMovingAverageSeries,
      segmentQuarterlySeries: kddiSegmentQuarterlySeries,
      segmentQuarterlyMovingAverageSeries: kddiSegmentQuarterlyMovingAverageSeries,
      expenseQuarterlySeries: [...kddiExpenseQuarterlySeries, kddiPersonnel],
      expenseQuarterlyMovingAverageSeries: kddiExpenseQuarterlyMovingAverageSeries,
      expenseQuarterlyContext: {
        heading: "営業費用",
        methodology:
          "売上原価と販売費及び一般管理費を負値で表示します。Q1は累計値、Q2以降は累計値の差分です。",
      },
      earningsAdjustmentQuarterlySeries: [...kddiEarningsAdjustmentQuarterlyData.quarterlySeries, ...kddiAdjustedInterestSeries],
      earningsAdjustmentQuarterlyMovingAverageSeries: [...kddiEarningsAdjustmentQuarterlyData.movingAverageSeries, ...kddiAdjustedInterestMovingAverageSeries],
      earningsAdjustmentSources: [...kddiEarningsAdjustmentQuarterlyData.sources, ...kddiAdjustedInterestSources],
      earningsAdjustmentQuarterlyContext: {
        heading: "金融収益費用・法人税等の四半期推移",
        warning: "調整後支払利息は営業CF調整の支払利息から推定リース負債金利を控除した参考値です。",
        methodology:
          "金融収益・費用と法人税等は帰属利益への符号付き寄与額です。調整後支払利息は営業CF調整項目の支払利息から推定したリース負債金利を控除した推計値です。四半期のリース金利は有価証券報告書の年額を4等分し、2027年3月期は2026年3月期の年額を仮置きしています。金融事業を含む連結CF項目に基づく推計で、非金融事業の現金支払利息の実績ではありません。訂正対象期は訂正後値を採用しています。",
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
          "2027年3月期から報告セグメントがテレコムコア・パーソナルグロース・ビジネスグロースに再編されています。2026年3月期は組替後の値で、第3・第4四半期は監査前の参考値です。それ以前は旧区分のため表示していません。",
        methodology:
          "対象は最新構成期（2027年3月期第2四半期累計）で連結売上高の10%以上を占めるセグメントです。セグメント利益は調整後営業利益ベースで、営業利益そのものではありません。値は決算詳細資料の四半期単独値です。",
      },
      fcfMovingAveragePoints: getKddiFreeCashFlowMovingAverageSeries(),
      movingAverageSources: kddiQuarterlyMovingAverageSources,
      segmentComposition: kddiSegmentCompositionView,
      description: {
        periodRange: "対象期間は2025年3月期Q1〜2027年3月期Q2です。",
        methodology:
          "損益はQ1が累計値、Q2以降は直前四半期までの累計値との差です。営業費用は売上原価と販売費及び一般管理費を負値で表示し、金融収益・費用と法人税等は符号付き寄与額、投下資本は四半期末残高です。2026年3月31日公表の過年度訂正の対象期は訂正版・訂正後の比較情報を採用しています。",
      },
    },
  },
  {
    slug: softbankCompany.slug,
    fiscalStart: 4,
    comparisonHistory: softbankComparisonHistory,
    comparisonInputs: {
      incomeTax: softbankEarningsAdjustmentQuarterlyData.incomeTaxHistory,
      ...softbankExpenseHistory,
    },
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
      quarterlyMovingAverageSeries: softbankQuarterlyMovingAverageSeries,
      segmentQuarterlySeries: softbankSegmentQuarterlySeries,
      segmentQuarterlyMovingAverageSeries: softbankSegmentQuarterlyMovingAverageSeries,
      expenseQuarterlySeries: withPersonnel([...softbankExpenseQuarterlySeries, ...sbPersonnel.series], personnelHistory.softbank),
      expenseQuarterlyMovingAverageSeries: [...softbankExpenseQuarterlyMovingAverageSeries, ...sbPersonnel.movingAverageSeries],
      expenseQuarterlyContext: {
        heading: "営業費用",
        methodology:
          "売上原価と販売費及び一般管理費を負値で表示します。Q1は累計値、Q2以降は累計値の差分です。",
      },
      earningsAdjustmentQuarterlySeries: [...softbankEarningsAdjustmentQuarterlyData.quarterlySeries, ...softbankAdjustedInterestSeries],
      earningsAdjustmentQuarterlyMovingAverageSeries: [...softbankEarningsAdjustmentQuarterlyData.movingAverageSeries, ...softbankAdjustedInterestMovingAverageSeries],
      earningsAdjustmentSources: [...softbankEarningsAdjustmentQuarterlyData.sources, ...softbankAdjustedInterestSources],
      earningsAdjustmentQuarterlyContext: {
        heading: "金融収益費用・法人税等の四半期推移",
        warning: "調整後支払利息は現金支払額（利息の支払額）から推定リース負債金利を控除した参考値です。",
        methodology:
          "金融収益・費用と法人税等は帰属利益への符号付き寄与額です。調整後支払利息は連結CFの利息の支払額（現金支払額）から推定したリース負債金利を控除した推計値で、金融費用の支払利息そのものではありません。四半期のリース金利は有価証券報告書の年額を4等分し、2027年3月期は2026年3月期の年額を仮置きしています。金融事業を含む連結CF項目に基づきます。",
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
          "対象は最新構成期（2027年3月期第2四半期累計）で連結売上高の10%以上を占めるセグメントです。セグメント利益は営業利益で、各年度の累計値の差分から単独四半期値を算出しています。過去期は翌年同期決算短信の前年同期比較値（遡及修正後）を採用しています。",
      },
      fcfMovingAveragePoints: getSoftbankFreeCashFlowMovingAverageSeries(),
      movingAverageSources: softbankQuarterlyMovingAverageSources,
      segmentComposition: softbankSegmentCompositionView,
      description: {
        periodRange: "対象期間は2025年3月期Q1〜2027年3月期Q2です。",
        methodology:
          "損益はQ1が累計値、Q2以降は直前四半期までの累計値との差です。営業費用は売上原価と販売費及び一般管理費を負値で表示し、金融収益・費用と法人税等は符号付き寄与額、調整後支払利息は現金支払額ベースの推計、投下資本は四半期末残高（有利子負債は十億円単位公表値の百万円換算）です。FCFは営業活動によるCFから有形固定資産及び無形資産の取得支出を差し引いた値で、会社公表のフリー・キャッシュ・フロー（営業CF＋投資CF）とは定義が異なります。",
      },
    },
  },
];
