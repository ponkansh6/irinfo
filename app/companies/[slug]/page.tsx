import { PageFrame } from "@/components/page-frame";
import { PresentationComparison } from "@/components/presentation-comparison/presentation-comparison";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EarningsSummaryView } from "@/components/earnings-summary/earnings-summary";
import { SectionNav } from "@/components/section-nav/section-nav";
import { EarningsSnapshot } from "@/components/earnings-summary/earnings-snapshot";
import { AnnualMetrics } from "@/components/earnings-summary/annual-metrics";
import { availableAnnualMetrics, personnelAnnual } from "@/lib/data/annual-selector";
import { companyPageEntries } from "@/lib/data/companies/company-registry";
import { hasValidQuarterlyPoints } from "@/lib/data/quarterly";

type CompanyPageProps = {
  params: Promise<{ slug: string }>;
};

function findCompany(slug: string) {
  return companyPageEntries.find((entry) => entry.slug === slug);
}

export function generateStaticParams() {
  return companyPageEntries.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({
  params,
}: CompanyPageProps): Promise<Metadata> {
  const { slug } = await params;
  const entry = findCompany(slug);

  if (!entry) {
    return { title: "IR情報", description: "IR情報" };
  }

  const title = `${entry.company.name} ${entry.period.label} 決算概要`;
  return {
    title: `${title} | IR情報`,
    description: `${title}。主要指標のグラフと決算プレゼンテーションの要点を掲載しています。`,
  };
}

export default async function CompanyPage({ params }: CompanyPageProps) {
  const { slug } = await params;
  const entry = findCompany(slug);

  if (!entry) {
    notFound();
  }

  const { annualFinancials, expenseQuarterlySeries } = entry.earnings;
  const annualMetrics = availableAnnualMetrics(annualFinancials, personnelAnnual(expenseQuarterlySeries), entry.earnings.adjustedOperatingAnnual);
  const sectionNavItems = [
    { id: "earnings-snapshot-heading", label: "業績概要" },
    { id: "earnings-summary-heading", label: "業績グラフ" },
    ...(entry.earnings.segmentQuarterlySeries?.some(hasValidQuarterlyPoints) && entry.earnings.segmentQuarterlyContext
      ? [{ id: "segment-quarterly-heading", label: "事業別利益" }]
      : []),
    ...(entry.earnings.segmentComposition.periods.length > 0
      ? [{ id: "segment-composition-heading", label: "構成比" }]
      : []),
    ...(expenseQuarterlySeries?.some(hasValidQuarterlyPoints)
      ? [{ id: "expense-quarterly-heading", label: "営業費用" }]
      : []),
    ...(entry.earnings.earningsAdjustmentQuarterlySeries?.some(hasValidQuarterlyPoints)
      ? [{ id: "earnings-adjustment-quarterly-heading", label: "金融・税" }]
      : []),
    { id: "profit-waterfall-operating-chart", label: "利益要因" },
    ...(entry.earnings.capitalQuarterlySeries?.some(hasValidQuarterlyPoints)
      ? [{ id: "capital-quarterly-heading", label: "投下資本" }]
      : []),
    { id: "free-cash-flow-chart", label: "FCF" },
    ...(annualMetrics.length ? [{ id: "annual-metrics-heading", label: "年間指標" }] : []),
    { id: "presentation-comparison-heading", label: "見解" },
  ];

  return (
    <PageFrame page="company" className="irDetail">
      <div className="pageHeader">
        <h1 className="pageTitle companyPageTitle">
          <span>{entry.company.name}</span>
          <span className="companyTitleSuffix">{entry.period.label} 決算概要</span>
        </h1>
      </div>
      <SectionNav items={sectionNavItems} />
      <EarningsSnapshot
        summary={entry.summary}
        chartKeys={[...entry.earnings.quarterlySeries.map(({ key }) => key), ...(entry.earnings.adjustedOperating?.series.map(({ key }) => key) ?? [])]}
      />
      <EarningsSummaryView
        summary={entry.summary}
        quarterlySeries={entry.earnings.quarterlySeries}
        adjustedOperating={entry.earnings.adjustedOperating}
        ebitda={entry.earnings.ebitda}
        fcfSeries={entry.earnings.fcfSeries}
        quarterlyMovingAverageSeries={entry.earnings.quarterlyMovingAverageSeries}
        segmentQuarterlySeries={entry.earnings.segmentQuarterlySeries}
        segmentQuarterlyMovingAverageSeries={entry.earnings.segmentQuarterlyMovingAverageSeries}
        expenseQuarterlySeries={entry.earnings.expenseQuarterlySeries}
        expenseQuarterlyMovingAverageSeries={entry.earnings.expenseQuarterlyMovingAverageSeries}
        earningsAdjustmentQuarterlySeries={entry.earnings.earningsAdjustmentQuarterlySeries}
        earningsAdjustmentQuarterlyMovingAverageSeries={entry.earnings.earningsAdjustmentQuarterlyMovingAverageSeries}
        earningsAdjustmentSources={entry.earnings.earningsAdjustmentSources}
        capitalQuarterlySeries={entry.earnings.capitalQuarterlySeries}
        capitalSources={entry.earnings.capitalSources}
        capitalContext={entry.earnings.capitalContext}
        earningsAdjustmentQuarterlyContext={entry.earnings.earningsAdjustmentQuarterlyContext}
        expenseQuarterlyContext={entry.earnings.expenseQuarterlyContext}
        segmentQuarterlyContext={entry.earnings.segmentQuarterlyContext}
        fcfMovingAveragePoints={entry.earnings.fcfMovingAveragePoints}
        companyFcf={entry.earnings.companyFcf}
        movingAverageSources={entry.earnings.movingAverageSources}
        nonGaapOperatingIncome={entry.earnings.nonGaapOperatingIncome}
        segmentComposition={entry.earnings.segmentComposition}
        description={entry.earnings.description}
      />
      <AnnualMetrics
        metrics={annualMetrics}
        fiscalStart={entry.fiscalStart}
        revenueLabel={annualFinancials.revenueLabel}
      />
      <PresentationComparison
        comparison={entry.comparison}
        presentation={entry.presentation}
      />
      <details className="companyReference">
        <summary>参考情報</summary>
        <div className="companyReferenceDetails">
          <span>証券コード: {entry.company.ticker}</span>
          <a
            href={entry.company.officialIrUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="公式IRページ（新しいタブで開く）"
          >
            公式IRページ
          </a>
        </div>
      </details>
    </PageFrame>
  );
}
