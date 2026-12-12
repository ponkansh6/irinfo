import { presentationComparison, type AnyPresentationComparison } from "@/lib/data/presentation-comparison";
import type {
  QuarterlySeries,
  FcfSeries,
  QuarterlyMovingAverageSeries,
  QuarterlyChartMovingAverageSeries,
  QuarterlyChartSeries,
  FcfMovingAveragePoint,
  FcfFinancialAdjustmentScope,
} from "@/lib/data/quarterly";
import type { SourceRef } from "@/lib/data/schema";
import type {
  RakutenSegmentKey,
  SegmentCompositionView,
  SegmentKey,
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
import { buildCapitalChartSeries, buildCashChartSeries } from "./capital-chart";
import { nttCash } from "./ntt-cash";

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
  rakutenInterestQuarterlySeries,
  rakutenInterestQuarterlyMovingAverageSeries,
} from "./rakuten-expense-quarterly";
import { nttAdjustedInterestSeries, nttAdjustedInterestMovingAverageSeries, nttAdjustedInterestSources, rakutenAdjustedInterestSeries, rakutenAdjustedInterestMovingAverageSeries, rakutenAdjustedInterestSources } from "./earnings-adjustment-data";
import { rakutenCapital, rakutenDebtSources } from "./rakuten-capital";
import { rakutenCash } from "./rakuten-cash";
import {
  nttEarningsAdjustmentQuarterlyData,
  rakutenEarningsAdjustmentQuarterlyData,
} from "./earnings-adjustment-data";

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
const nttCashChart = buildCashChartSeries(nttCapital, nttCash.values, {
  company: "NTT",
  periodSuffix: "年度",
  rangeLabel: "2024年度Q1〜2026年度Q2",
  latestNote: "2026年度はQ2まで公表済み",
  label: "現金及び現金同等物（銀行事業を除く）",
  note: nttCash.methodology,
  additionalSources: nttCash.sources,
});
const rakutenCashChart = buildCashChartSeries(rakutenCapital, rakutenCash.values, {
  company: "楽天グループ",
  periodSuffix: "年12月期",
  rangeLabel: "2024年12月期Q1〜2026年12月期Q3",
  latestNote: "2026年12月期はQ3まで公表済み",
  label: "現金及び現金同等物（金融5社を除く）",
  note: rakutenCash.methodology,
  additionalSources: rakutenCash.sources,
});

export type CompanyPageEntry = {
  slug: string;
  company: typeof nttCompany;
  period: typeof nttEarningsSummary.period;
  summary: typeof nttEarningsSummary;
  presentation: typeof nttPresentation;
  comparison: AnyPresentationComparison;
  earnings: {
    quarterlySeries: readonly QuarterlySeries<string>[];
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
    cashQuarterlySeries?: QuarterlyChartSeries<string>;
    cashSources?: readonly SourceRef[];
    cashContext?: {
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
      warning: string;
      methodology: string;
    };
    segmentQuarterlyContext?: {
      heading: string;
      warning: string;
      methodology: string;
    };
    fcfMovingAveragePoints: readonly FcfMovingAveragePoint<string>[];
    fcfFinancialAdjustedMovingAveragePoints?: readonly FcfMovingAveragePoint<string>[];
    fcfReceivablesFinancialAdjustedMovingAveragePoints?: readonly FcfMovingAveragePoint<string>[];
    fcfFinancialAdjustmentScope?: FcfFinancialAdjustmentScope;
    movingAverageSources: readonly SourceRef[];
    segmentComposition: SegmentCompositionView<SegmentKey | RakutenSegmentKey>;
    description: {
      periodRange: string;
      latestNote: string;
    };
  };
};

export const companyPageEntries: readonly CompanyPageEntry[] = [
  {
    slug: nttCompany.slug,
    company: nttCompany,
    period: nttEarningsSummary.period,
    summary: nttEarningsSummary,
    presentation: nttPresentation,
    comparison: presentationComparison,
    earnings: {
      quarterlySeries: nttQuarterlySeries,
      fcfSeries: getFreeCashFlowSeries(),
      quarterlyMovingAverageSeries: nttQuarterlyMovingAverageSeries,
      segmentQuarterlySeries: nttSegmentQuarterlySeries,
      segmentQuarterlyMovingAverageSeries: nttSegmentQuarterlyMovingAverageSeries,
      expenseQuarterlySeries: nttCostQuarterlySeries,
      expenseQuarterlyMovingAverageSeries: nttCostQuarterlyMovingAverageSeries,
      earningsAdjustmentQuarterlySeries: [...nttEarningsAdjustmentQuarterlyData.quarterlySeries, ...nttAdjustedInterestSeries],
      earningsAdjustmentQuarterlyMovingAverageSeries: [...nttEarningsAdjustmentQuarterlyData.movingAverageSeries, ...nttAdjustedInterestMovingAverageSeries],
      earningsAdjustmentSources: [...nttEarningsAdjustmentQuarterlyData.sources, ...nttAdjustedInterestSources],
      capitalQuarterlySeries: nttCapitalCharts.series,
      capitalSources: nttCapitalCharts.sources,
      capitalContext: {
        heading: "投下資本の内訳",
        warning: "2025年度Q2までは銀行連結前の連結値（カード事業などを含む）、2025年度Q3以降は金融事業を除く有利子負債を表示しています。自己資本は全期間で金融事業を含む連結値です。",
        methodology:
          "有利子負債は2025年度Q2まで銀行連結前の連結貸借対照表の短期・長期借入債務合計、2025年度Q3以降は金融事業を除く残高です。2025年度Q3は連結有利子負債から資料記載の金融事業額を差し引いた参考値です。2025年度Q4以降は会社公表値で、2025年度Q4と2026年度Q1は事業運営体制変更を反映した再分類参考値です。自己資本は金融事業を含む連結貸借対照表の株主資本合計です。単位は百万円です。",
      },
      cashQuarterlySeries: nttCashChart.series,
      cashSources: nttCashChart.sources,
      cashContext: {
        warning: nttCash.warning,
        methodology: nttCash.methodology,
      },
      earningsAdjustmentQuarterlyContext: {
        heading: "金融収益費用・法人税等の四半期推移",
        warning: "2024年度Q1〜2026年度Q2を表示しています。調整後支払利息（推計）は営業CF調整の支払利息から推定したリース負債金利を控除した参考値です。四半期リース金利は有価証券報告書の年額を4等分し、2026年度は2025年度額を仮置きしています。金融事業を含む連結CF項目を用いた推計で、非金融事業の現金支払利息の実績ではありません。",
        methodology: "各科目の累計値から単独四半期値を算出します。金融収益・費用と法人税等は帰属利益への符号付き寄与額（百万円）です。調整後支払利息（推計）は、営業CF調整項目の支払利息の累計差分から、年次リース負債金利費用を四等分した推計額を控除します。4期MAは直近4四半期の単独値の等重み平均です。",
      },
      expenseQuarterlyContext: {
        heading: "営業費用の四半期推移",
        warning: "人件費・減価償却費及び除却費・経費を表示しています。2026年度はQ2まで公表済みです。",
        methodology: "Q1は累計値、Q2以降は当該累計値から直前四半期までの累計値を差し引いています。4期MAは連続する四半期単独値の等重み平均です。",
      },
      segmentQuarterlyContext: {
        heading: "セグメント別営業利益",
        warning: "2026年度はQ2まで公表済みです。",
        methodology:
          "Q1は累計営業利益を表示し、Q2以降は同一年度の直前四半期までの累計値との差から四半期単独値を算出しています。4期MAは四半期単独値の直近4期平均です。",
      },
      fcfMovingAveragePoints: getFreeCashFlowMovingAverageSeries(),
      fcfFinancialAdjustedMovingAveragePoints:
        getNttReceivablesBankAdjustedFreeCashFlowMovingAverageSeries(),
      fcfFinancialAdjustmentScope: "receivables-bank-items",
      movingAverageSources: nttQuarterlyMovingAverageSources,
      segmentComposition: nttSegmentCompositionView,
      description: {
        periodRange:
          "主要4指標の2024年度Q1〜2026年度Q2までの四半期単独値と、2025年度 第2四半期と2026年度 第2四半期のセグメント構成前年同期比比較を表示しています。",
        latestNote: "2026年度はQ2まで公表済みです。",
      },
    },
  },
  {
    slug: rakutenCompany.slug,
    company: rakutenCompany,
    period: rakutenEarningsSummary.period,
    summary: rakutenEarningsSummary,
    presentation: rakutenPresentation,
    comparison: rakutenPresentationComparison,
    earnings: {
      quarterlySeries: rakutenQuarterlySeries,
      fcfSeries: getRakutenFreeCashFlowSeries(),
      quarterlyMovingAverageSeries: rakutenQuarterlyMovingAverageSeries,
      segmentQuarterlySeries: rakutenSegmentQuarterlySeries,
      segmentQuarterlyMovingAverageSeries: rakutenSegmentQuarterlyMovingAverageSeries,
      expenseQuarterlySeries: [...rakutenExpenseQuarterlySeries, ...rakutenInterestQuarterlySeries],
      expenseQuarterlyMovingAverageSeries: [
        ...rakutenExpenseQuarterlyMovingAverageSeries,
        ...rakutenInterestQuarterlyMovingAverageSeries,
      ],
      earningsAdjustmentQuarterlySeries: [...rakutenEarningsAdjustmentQuarterlyData.quarterlySeries, ...rakutenAdjustedInterestSeries],
      earningsAdjustmentQuarterlyMovingAverageSeries: [...rakutenEarningsAdjustmentQuarterlyData.movingAverageSeries, ...rakutenAdjustedInterestMovingAverageSeries],
      earningsAdjustmentSources: [...rakutenEarningsAdjustmentQuarterlyData.sources, ...rakutenAdjustedInterestSources],
      capitalQuarterlySeries: rakutenCapitalCharts.series,
      capitalSources: rakutenCapitalCharts.sources,
      capitalContext: {
        heading: "投下資本の内訳",
        warning: "有利子負債は金融事業を除く参考値です。自己資本は金融事業を含む連結値です。2024年12月期Q1〜2026年12月期Q3の各四半期末残高を表示しています。",
        methodology:
          "有利子負債は連結貸借対照表の社債及び借入金のみを使用した参考値です。証券・カード・銀行事業の借入金、銀行預金、リース負債等を含まず、会社公表の非金融事業総有利子負債（社債及び借入金＋リース負債）とは範囲が異なります。自己資本は金融事業を含む連結貸借対照表の親会社所有者帰属持分です。単位は百万円です。",
      },
      cashQuarterlySeries: rakutenCashChart.series,
      cashSources: rakutenCashChart.sources,
      cashContext: {
        warning: rakutenCash.warning,
        methodology: rakutenCash.methodology,
      },
      earningsAdjustmentQuarterlyContext: {
        heading: "金融収益費用・法人税等の四半期推移",
        warning: "2024年Q1〜2026年Q3を表示しています。調整後支払利息（推計）は金融費用の支払利息からLyft関連金利とリース負債金利を控除した参考値です。四半期リース金利は年額を4等分し、2026年は2025年額を仮置き、Lyft関連金利は2026年を0と仮定しています。非金融事業の現金支払利息の実績ではありません。",
        methodology: "金融収益・費用と法人税等は累計値から単独四半期値を算出した帰属利益への符号付き寄与額（百万円）です。調整後支払利息は各四半期の支払利息とLyft関連金利の累計差分から単独額を算出し、推定した四半期リース金利を控除しています。4期MAは直近4四半期の単独値の等重み平均です。",
      },
      expenseQuarterlyContext: {
        heading: "営業費用の四半期推移",
        warning: "原価・人件費・減価償却費・広告など販促に加え、金融事業の支払利息を表示しています。2026年12月期はQ3まで公表済みです。",
        methodology: "Q1は累計値、Q2以降は当該累計値から直前四半期までの累計値を差し引いています。支払利息は累計値が確認できる期のみ四半期単独値を算出し、不足する期は欠損として扱います。4期MAは連続する四半期単独値の等重み平均で、窓内に欠損があれば表示しません。費用は負値で表示しています。",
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
        periodRange:
          "主要4指標と主要3セグメントの2024年12月期Q1〜2026年12月期Q3までの四半期単独値を表示しています。",
        latestNote: "2026年12月期はQ3まで公表済みです。",
      },
    },
  },
];
