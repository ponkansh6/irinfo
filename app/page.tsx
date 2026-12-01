import { companyPageEntries } from "@/lib/data/companies/company-registry";

export default function Home() {
  return (
    <main className="page">
      <div className="pageHeader">
        <h1 className="pageTitle">IR情報</h1>
        <p className="pageLead">
          上場企業の四半期決算概要と、公式の決算説明資料へのリンクを掲載しています。
        </p>
      </div>
      <section className="section" aria-labelledby="companies-heading">
        <h2 id="companies-heading" className="sectionTitle">
          企業一覧
        </h2>
        <ul className="companyList">
          {companyPageEntries.map(({ company, period }) => (
            <li key={company.slug} className="companyItem">
              <h3 className="companyName">{company.name}</h3>
              <p className="metaRow">
                <span>証券コード: {company.ticker}</span>
                <span>最新四半期: {period.label}</span>
              </p>
              <a
                className="companyLink"
                href={`/companies/${company.slug}`}
                aria-label={`${company.name} ${period.label}の決算概要を見る`}
              >
                決算概要を見る
              </a>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
