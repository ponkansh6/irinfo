import { companyPageEntries } from "@/lib/data/companies/company-registry";

const heroChartPoints = [
  { x: 61, y: 103, barY: 112, barHeight: 58 },
  { x: 113, y: 82, barY: 92, barHeight: 78 },
  { x: 165, y: 92, barY: 105, barHeight: 65 },
  { x: 217, y: 60, barY: 72, barHeight: 98 },
  { x: 269, y: 68, barY: 82, barHeight: 88 },
  { x: 321, y: 37, barY: 48, barHeight: 122 },
  { x: 373, y: 48, barY: 61, barHeight: 109 },
];

export default function Home() {
  return (
    <main className="page">
      <div className="pageHeader">
        <div className="homeHeroCopy">
          <h1 className="pageTitle">企業の決算を読む</h1>
          <p className="pageLead homeLead">
            <span>企業ごとの最新四半期決算の要点を確認し、</span>
            <span>公式IRページから決算説明資料へ進めます。</span>
          </p>
        </div>
        <svg
          className="homeHeroArt"
          viewBox="0 0 390 210"
          fill="none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="chartFade" x1="195" y1="12" x2="195" y2="190" gradientUnits="userSpaceOnUse">
              <stop stopColor="#4568E8" stopOpacity=".32" />
              <stop offset="1" stopColor="#4568E8" stopOpacity=".08" />
            </linearGradient>
          </defs>
          {[38, 82, 126, 170].map((y) => (
            <path key={y} d={`M12 ${y}H378`} stroke="#AEBBD0" strokeOpacity=".45" strokeDasharray="2 6" />
          ))}
          {heroChartPoints.map(({ x, barY, barHeight }) => (
            <rect
              key={x}
              x={x - 11}
              y={barY}
              width="23"
              height={barHeight}
              rx="4"
              fill="url(#chartFade)"
              stroke="#4568E8"
              strokeOpacity=".32"
            />
          ))}
          <polyline
            points={heroChartPoints.map(({ x, y }) => `${x},${y}`).join(" ")}
            stroke="#3156DF"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {heroChartPoints.map(({ x: cx, y: cy }) => (
            <circle
              key={cx}
              cx={cx}
              cy={cy}
              r="3.5"
              fill="white"
              stroke="#3156DF"
              strokeWidth="2"
            />
          ))}
          <path d="M12 171H378" stroke="#8090A8" strokeOpacity=".42" />
        </svg>
      </div>
      <section className="section" aria-labelledby="companies-heading">
        <div className="companyListHeading">
          <h2 id="companies-heading" className="sectionTitle">企業一覧</h2>
          <p className="companyCount">{companyPageEntries.length}社</p>
        </div>
        <a className="compareLink" href="/compare">
          各社の4期MAを比較 <span aria-hidden="true">→</span>
        </a>
        <ul className="companyList">
          {companyPageEntries.map(({ company, period }) => (
            <li key={company.slug} className="companyItem">
              <div className="companyInfo">
                <h3 className="companyName">{company.name}</h3>
                <p className="metaRow">
                  <span className="companyMetaItem">
                    証券コード: {company.ticker}
                  </span>
                  <span className="companyMetaItem">
                    最新四半期: {period.label}
                  </span>
                </p>
              </div>
              <a
                className="companyLink"
                href={`/companies/${company.slug}`}
                aria-label={`${company.name} ${period.label}の決算概要を見る`}
              >
                決算概要を見る
                <svg
                  className="companyLinkArrow"
                  viewBox="0 0 20 20"
                  aria-hidden="true"
                >
                  <path
                    d="M3.5 10h12m-5-5 5 5-5 5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </a>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
