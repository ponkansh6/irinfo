import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EarningsSummaryView } from "@/components/earnings-summary/earnings-summary";
import { GuidanceView } from "@/components/guidance/guidance";
import { PresentationList } from "@/components/presentation-list/presentation-list";
import {
  nttCompany,
  nttDividendGuidance,
  nttEarningsSummary,
  nttForecastGuidance,
  nttKessanSource,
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
    forecast: nttForecastGuidance,
    dividends: nttDividendGuidance,
    guidanceSources: [nttKessanSource],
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
    description: `${title}。主要指標と決算プレゼンテーションの要点を掲載しています。`,
  };
}

export default async function CompanyPage({ params }: CompanyPageProps) {
  const { slug } = await params;
  const entry = findCompany(slug);

  if (!entry) {
    notFound();
  }

  return (
    <main className="page">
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
      <EarningsSummaryView summary={entry.summary} />
      <GuidanceView
        title="通期業績予想"
        caption={`${entry.period.label} の通期業績予想`}
        items={entry.forecast}
        sources={entry.guidanceSources}
      />
      <GuidanceView
        title="配当"
        caption={`${entry.period.label} の配当`}
        items={entry.dividends}
        sources={entry.guidanceSources}
      />
      <PresentationList presentation={entry.presentation} />
    </main>
  );
}
