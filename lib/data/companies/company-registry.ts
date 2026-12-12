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
import { nttCapital } from "./ntt-capital";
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
import { rakutenCapital } from "./rakuten-capital";
import {
  nttEarningsAdjustmentQuarterlyData,
  rakutenEarningsAdjustmentQuarterlyData,
} from "./earnings-adjustment-data";

const nttCapitalCharts = buildCapitalChartSeries(nttCapital, {
  company: "NTT",
  periodSuffix: "年度",
  rangeLabel: "2024年度Q1〜2026年度Q2",
  latestNote: "2026年度はQ2まで公表済み",
  debtNote: "短期借入債務と長期借入債務の合計。リース負債とその他の金融負債を除く。",
  equityNote: "貸借対照表の株主資本合計。",
});
const rakutenCapitalCharts = buildCapitalChartSeries(rakutenCapital, {
  company: "楽天グループ",
  periodSuffix: "年12月期",
  rangeLabel: "2024年12月期Q1〜2026年12月期Q3",
  latestNote: "2026年12月期はQ3まで公表済み",
  debtNote:
    "社債及び借入金、証券事業の借入金、カード事業の社債及び借入金、銀行事業の借入金の合計。銀行預金、証券事業の金融負債、その他の金融負債、リース負債を除く。",
  equityNote: "親会社の所有者に帰属する持分合計。",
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
      earningsAdjustmentQuarterlySeries: nttEarningsAdjustmentQuarterlyData.quarterlySeries,
      earningsAdjustmentQuarterlyMovingAverageSeries: nttEarningsAdjustmentQuarterlyData.movingAverageSeries,
      earningsAdjustmentSources: nttEarningsAdjustmentQuarterlyData.sources,
      capitalQuarterlySeries: nttCapitalCharts.series,
      capitalSources: nttCapitalCharts.sources,
      capitalContext: {
        heading: "投下資本の内訳（ROIC用）",
        warning: "2024年度Q1〜2026年度Q2の各四半期末残高を表示しています。",
        methodology:
          "有利子負債は短期借入債務と長期借入債務の合計で、リース負債とその他の金融負債を含みません。自己資本は貸借対照表の株主資本合計です。単位は百万円です。",
      },
      earningsAdjustmentQuarterlyContext: {
        heading: "金融収益費用・法人税等の四半期推移",
        warning: "2024年度Q1〜2026年度Q2を表示しています。4期MAは2023年度Q2〜2024年度Q1の単独値から算出します。",
        methodology: "各科目の累計値から単独四半期値を算出します。金融収益・費用と法人税等は帰属利益への符号付き寄与額（百万円）です。4期MAは直近4四半期の単独値の等重み平均です。",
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
      expenseQuarterlySeries: rakutenExpenseQuarterlySeries,
      expenseQuarterlyMovingAverageSeries: rakutenExpenseQuarterlyMovingAverageSeries,
      earningsAdjustmentQuarterlySeries: rakutenEarningsAdjustmentQuarterlyData.quarterlySeries,
      earningsAdjustmentQuarterlyMovingAverageSeries: rakutenEarningsAdjustmentQuarterlyData.movingAverageSeries,
      earningsAdjustmentSources: rakutenEarningsAdjustmentQuarterlyData.sources,
      capitalQuarterlySeries: rakutenCapitalCharts.series,
      capitalSources: rakutenCapitalCharts.sources,
      capitalContext: {
        heading: "投下資本の内訳（ROIC用）",
        warning: "2024年12月期Q1〜2026年12月期Q3の各四半期末残高を表示しています。",
        methodology:
          "有利子負債は連結貸借対照表の「社債及び借入金」「証券事業の借入金」「カード事業の社債及び借入金」「銀行事業の借入金」の合計です。銀行預金、証券事業の金融負債、その他の金融負債、リース負債は含みません。自己資本は親会社の所有者に帰属する持分合計です。単位は百万円です。",
      },
      earningsAdjustmentQuarterlyContext: {
        heading: "金融収益費用・法人税等の四半期推移",
        warning: "2024年Q1〜2026年Q3を表示しています。4期MAは2023年Q2〜2024年Q1の単独値から算出します。",
        methodology: "各科目の累計値から単独四半期値を算出します。金融収益・費用と法人税等は帰属利益への符号付き寄与額（百万円）です。4期MAは直近4四半期の単独値の等重み平均です。",
      },
      expenseQuarterlyContext: {
        heading: "営業費用の四半期推移",
        warning: "原価・人件費・減価償却費・広告など販促を表示しています。2026年12月期はQ3まで公表済みです。",
        methodology: "Q1は累計値、Q2以降は当該累計値から直前四半期までの累計値を差し引いています。4期MAは連続する四半期単独値の等重み平均です。費用は負値で表示しています。",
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
