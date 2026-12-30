import { formatMetricValue, YearChange } from "@/components/earnings-summary/metric-value";
import { PageFrame } from "@/components/page-frame";
import { companyPageEntries } from "@/lib/data/companies/company-registry";
import { selectHomeOperatingProfit } from "@/lib/data/home-operating-profit";
import { RevenueTrend } from "./revenue-trend";
import styles from "./page.module.css";

const columns = [
  { key: "operatingRevenue", label: "売上高・営業収益" },
  { key: "operatingIncome", label: "営業利益" },
  { key: "netIncomeAttributableToOwners", label: "親会社帰属利益" },
];

export default function Home() {
  return (
    <PageFrame page="home" className={styles.home}>
      <header className={styles.intro}>
        <h1 className="pageTitle">四半期決算</h1>
        <span>{companyPageEntries.length}社</span>
        <p>期初からの累計額と前年同期比</p>
      </header>
      <section aria-label="企業一覧" className={styles.directory}>
        <div className={styles.head} aria-hidden="true">
          <span>企業名・決算期</span>
          {columns.map(({ key, label }) => <span key={key}>{label}</span>)}
          <span>売上推移（4期MA）</span>
        </div>
        <ul className={styles.list}>
          {companyPageEntries.map(({ company, period, summary, earnings }) => {
            const trend = earnings.quarterlyMovingAverageSeries.find((s) => s.key === "operatingRevenue");
            return (
              <li key={company.slug}>
                <a
                  className={styles.row}
                  href={`/companies/${company.slug}`}
                  aria-label={`${company.name} ${period.label}の決算概要を見る`}
                  aria-describedby={`metrics-${company.slug}`}
                >
                  <div className={styles.company}>
                    <h2>{company.name}</h2>
                    {company.ticker && (
                      <span className={styles.ticker}>
                        <span className={styles.srOnly}>証券コード: </span>{company.ticker}
                      </span>
                    )}
                    <span className={styles.period}>{period.label}</span>
                  </div>
                  <dl className={styles.metrics} id={`metrics-${company.slug}`}>
                    {columns.map(({ key, label }) => {
                      const metric = key === "operatingIncome"
                        ? selectHomeOperatingProfit(company.slug, summary.metrics)
                        : summary.metrics.find((m) => m.key === key);
                      const isAdjusted = metric?.key === "adjustedOperatingIncome";
                      return (
                        <div key={key} className={isAdjusted ? styles.adjustedProfit : undefined}>
                          <dt>{key === "operatingRevenue" || isAdjusted ? metric?.label ?? label : label}</dt>
                          <dd>{metric ? formatMetricValue(metric) : "—"}</dd>
                          <dd>
                            <span className={styles.srOnly}>前年同期比 </span>
                            <YearChange percent={metric?.value == null ? null : metric.yoyPercent} />
                          </dd>
                        </div>
                      );
                    })}
                  </dl>
                  <div className={styles.trend}>
                    <RevenueTrend slug={company.slug} points={trend?.points ?? []} />
                  </div>
                  <svg className={styles.arrow} aria-hidden="true" viewBox="0 0 20 20" fill="none">
                    <path d="m7 4 6 6-6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </a>
              </li>
            );
          })}
        </ul>
      </section>
      <p className={styles.note}>
        折れ線は売上高・営業収益・売上収益の4期移動平均（直近8四半期）です。縦軸は企業ごとに異なります。
        「—」はデータなしを示します。
      </p>
    </PageFrame>
  );
}
