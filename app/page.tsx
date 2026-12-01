import { companyPageEntries } from "@/lib/data/companies/company-registry";

export default function Home() {
  return (
    <main className="page">
      <div className="pageHeader">
        <h1 className="pageTitle">企業の決算を読む</h1>
        <p className="pageLead">
          企業ごとの最新四半期決算の要点を確認し、公式IRページから決算説明資料へ進めます。
        </p>
      </div>
      <section className="section" aria-labelledby="companies-heading">
        <div className="companyListHeading">
          <h2 id="companies-heading" className="sectionTitle">企業一覧</h2>
          <p>{companyPageEntries.length}社</p>
        </div>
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
