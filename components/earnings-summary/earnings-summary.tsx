import { SourceList } from "@/components/source-citation/source-list";
import { QuarterlyChart } from "@/components/metric-chart/quarterly-chart";
import { FcfChart } from "@/components/metric-chart/fcf-chart";
import { SegmentBandChart } from "@/components/metric-chart/segment-band-chart";
import type { EarningsSummary } from "@/lib/data/schema";
import { nttQuarterlySeries, getFreeCashFlowSeries } from "@/lib/data/companies/ntt-quarterly";
import { nttSegmentCompositionView } from "@/lib/data/companies/ntt-segments";
import styles from "./earnings-summary.module.css";

type EarningsSummaryViewProps = {
  summary: EarningsSummary;
};

export function EarningsSummaryView({ summary }: EarningsSummaryViewProps) {
  const fcfSeries = getFreeCashFlowSeries();

  return (
    <section aria-labelledby="earnings-summary-heading" className="section">
      <h2 id="earnings-summary-heading" className="sectionTitle">
        決算概要
      </h2>
      <p className={styles.period}>
        {summary.period.label}
        {summary.period.isCumulative ? "（累計）" : ""}
      </p>
      <p className={styles.description}>
        主要4指標の2024年度Q1〜2026年度Q2までの四半期単独値と、2025年度 第2四半期と2026年度 第2四半期のセグメント構成前年同期比比較を表示しています。
        2026年度はQ2まで公表済みです。
      </p>
      <div className={styles.chartList}>
        {nttQuarterlySeries.map((item) => (
          <QuarterlyChart key={item.key} series={item} />
        ))}
        <FcfChart series={fcfSeries} />
        <SegmentBandChart composition={nttSegmentCompositionView} />
      </div>
      <div className="sourceList">
        <SourceList
          sources={[
            ...nttQuarterlySeries.flatMap((series) => series.sources),
            ...fcfSeries.sources,
            nttSegmentCompositionView.source,
            ...summary.sources,
          ]}
        />
      </div>
    </section>
  );
}
