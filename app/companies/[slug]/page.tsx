import { presentationComparison } from "@/lib/data/presentation-comparison";
import { PresentationComparison } from "@/components/presentation-comparison/presentation-comparison";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EarningsSummaryView } from "@/components/earnings-summary/earnings-summary";
import { PresentationList } from "@/components/presentation-list/presentation-list";
import {
  nttCompany,
  nttEarningsSummary,
  nttPresentation,
} from "@/lib/data/companies/ntt";

type CompanyPageProps = {
  params: Promise<{ slug: string }>;
};

const companies = [
  {
    slug: nttCompany.slug,
    company: nttCompany,
    period: nttEarningsSummary.period,
    summary: nttEarningsSummary,
    presentation: nttPresentation,
  },
];

function findCompany(slug: string) {
  return companies.find((entry) => entry.slug === slug);
}

export function generateStaticParams() {
  return companies.map(({ slug }) => ({ slug }));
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
        <h1 className="pageTitle">
          {entry.company.name} {entry.period.label} 決算概要
        </h1>
        <p className="metaRow">
          <span>証券コード: {entry.company.ticker}</span>
          <a
            href={entry.company.officialIrUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            公式IRページ
          </a>
        </p>
      </div>
      <nav className="sectionNav" aria-label="ページ内目次">
        <ul>
          <li>
            <a href="#earnings-summary-heading">決算概要</a>
          </li>
          <li>
            <a href="#presentation-heading">決算プレゼンテーション</a>
          </li>
          <li>
            <a href="#presentation-comparison-heading">前期・当期比較</a>
          </li>
        </ul>
      </nav>
      <EarningsSummaryView summary={entry.summary} />
      <PresentationList presentation={entry.presentation} />
      <PresentationComparison comparison={presentationComparison} />
    </main>
  );
}
