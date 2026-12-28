import { companyPageEntries } from "@/lib/data/companies/company-registry";

export default function Home() {
  return (
    <main className="page home">
      <header className="pageHeader">
        <h1 className="pageTitle">企業の決算を読む</h1>
        <p className="pageLead">最新の決算概要と各社の4期移動平均を確認できます。</p>
      </header>
      <section aria-labelledby="companies-heading">
        <div className="companyListHeading">
          <h2 id="companies-heading" className="sectionTitle">企業一覧</h2>
          <p className="companyCount">{companyPageEntries.length}社</p>
          <a className="compareLink" href="/compare">
            各社の4期MA・長期推移を比較 <span aria-hidden="true">→</span>
          </a>
        </div>
        <ul className="companyList">
          {companyPageEntries.map(({ company, period }) => (
            <li key={company.slug} className="companyItem">
              <a
                className="companyLink"
                href={`/companies/${company.slug}`}
                aria-label={`${company.name} ${period.label}の決算概要を見る`}
              >
                <div>
                  <h3 className="companyName">{company.name}</h3>
                  <span>証券コード: {company.ticker}</span>
                </div>
                <span>最新四半期: {period.label}</span>
                <span className="companyAction">
                  <span>決算概要を見る</span>
                  <span aria-hidden="true">→</span>
                </span>
              </a>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
