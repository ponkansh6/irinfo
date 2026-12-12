import { PresentationComparison } from "@/components/presentation-comparison/presentation-comparison";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EarningsSummaryView } from "@/components/earnings-summary/earnings-summary";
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
      <nav className="sectionNav" aria-label="ページ内目次">
        <ul>
          <li>
            <a href="#earnings-summary-heading">グラフ</a>
          </li>
          <li>
            <a href="#presentation-comparison-heading">前期と当期の見解</a>
          </li>
        </ul>
      </nav>
      <EarningsSummaryView
        summary={entry.summary}
        quarterlySeries={entry.earnings.quarterlySeries}
        fcfSeries={entry.earnings.fcfSeries}
        quarterlyMovingAverageSeries={entry.earnings.quarterlyMovingAverageSeries}
        segmentQuarterlySeries={entry.earnings.segmentQuarterlySeries}
        segmentQuarterlyMovingAverageSeries={entry.earnings.segmentQuarterlyMovingAverageSeries}
        expenseQuarterlySeries={entry.earnings.expenseQuarterlySeries}
        expenseQuarterlyMovingAverageSeries={entry.earnings.expenseQuarterlyMovingAverageSeries}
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
