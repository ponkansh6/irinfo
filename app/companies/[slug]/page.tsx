import { PresentationComparison } from "@/components/presentation-comparison/presentation-comparison";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EarningsSummaryView } from "@/components/earnings-summary/earnings-summary";
import { SectionNav } from "@/components/section-nav/section-nav";
import { EarningsSnapshot } from "@/components/earnings-summary/earnings-snapshot";
import { companyPageEntries } from "@/lib/data/companies/company-registry";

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

  const sectionNavItems = [
    { id: "earnings-snapshot-heading", label: "業績概要" },
    { id: "earnings-summary-heading", label: "業績グラフ" },
    ...(entry.earnings.capitalQuarterlySeries?.length
      ? [{ id: "capital-quarterly-heading", label: "投下資本" }]
      : []),
    ...(entry.earnings.cashQuarterlySeries
      ? [{ id: "cash-quarterly-heading", label: "現金等" }]
      : []),
    ...(entry.earnings.segmentQuarterlySeries?.length && entry.earnings.segmentQuarterlyContext
      ? [{ id: "segment-quarterly-heading", label: "事業別利益" }]
      : []),
    ...(entry.earnings.expenseQuarterlySeries?.length
      ? [{ id: "expense-quarterly-heading", label: "営業費用" }]
      : []),
    { id: "free-cash-flow-chart", label: "FCF" },
    ...(entry.earnings.segmentComposition.periods.length > 0
      ? [{ id: "segment-composition-heading", label: "構成比" }]
      : []),
    ...(entry.earnings.earningsAdjustmentQuarterlySeries?.length
      ? [{ id: "earnings-adjustment-quarterly-heading", label: "金融・税" }]
      : []),
    { id: "profit-waterfall-operating-chart", label: "利益要因" },
    { id: "presentation-comparison-heading", label: "見解" },
  ];

  return (
    <main className="page irDetail">
      <a className="backLink" href="/">
        企業一覧に戻る
      </a>
      <div className="pageHeader">
        <h1 className="pageTitle companyPageTitle">
          <span>{entry.company.name}</span>
          <span className="companyTitleSuffix">{entry.period.label} 決算概要</span>
        </h1>
      </div>
      <SectionNav items={sectionNavItems} />
      <EarningsSnapshot summary={entry.summary} />
      <EarningsSummaryView
        summary={entry.summary}
        quarterlySeries={entry.earnings.quarterlySeries}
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
        cashQuarterlySeries={entry.earnings.cashQuarterlySeries}
        cashSources={entry.earnings.cashSources}
        cashContext={entry.earnings.cashContext}
        earningsAdjustmentQuarterlyContext={entry.earnings.earningsAdjustmentQuarterlyContext}
        expenseQuarterlyContext={entry.earnings.expenseQuarterlyContext}
        segmentQuarterlyContext={entry.earnings.segmentQuarterlyContext}
        fcfMovingAveragePoints={entry.earnings.fcfMovingAveragePoints}
        fcfFinancialAdjustedMovingAveragePoints={
          entry.earnings.fcfFinancialAdjustedMovingAveragePoints
        }
        fcfReceivablesFinancialAdjustedMovingAveragePoints={
          entry.earnings.fcfReceivablesFinancialAdjustedMovingAveragePoints
        }
        fcfFinancialAdjustmentScope={entry.earnings.fcfFinancialAdjustmentScope}
        movingAverageSources={entry.earnings.movingAverageSources}
        segmentComposition={entry.earnings.segmentComposition}
        description={entry.earnings.description}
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
    </main>
  );
}
