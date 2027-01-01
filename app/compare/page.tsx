import { PageFrame } from "@/components/page-frame";
import s from "./panel.module.css";
import { comparison } from "@/lib/data/ma-comparison";
import { annualComparison } from "@/lib/data/annual-comparison";
import { annualComparisonKeys, type AnnualComparisonKey } from "@/lib/data/comparison-metric-definitions";
import ComparisonView from "./comparison-view";

export const metadata = { title: "4期MA・長期比較 | IR情報" };

export default function Compare() {
  return (
    <PageFrame page="compare" className={s.page}>
      <div className={s.intro}>
        <h1 className="pageTitle">企業比較</h1>
        <details className={s.lead}>
          <summary>比較できる指標</summary>
          <p className="pageLead">4期移動平均（売上高・営業収益、営業利益、親会社帰属利益、営業費用、設備投資額、EBITDA、EBITDA算出用の減価償却費等、ROIC（概算）、純利益率、ネットデット/EBITDA）と、年次の売上高・営業収益、営業利益、親会社帰属利益、営業費用、設備投資額、人件費、ROIC（概算）、純利益率、ネットデット/EBITDAを比較できます。</p>
        </details>
      </div>
      <ComparisonView
        rows={comparison()}
        annual={Object.fromEntries(
          annualComparisonKeys.map((key) => {
            const data = annualComparison(key);
            // 出典リンクは reports を使う。検証用の詳細メタデータはサーバーに残す。
            const rows = data.rows.map(({ reportDetails: _details, ...row }) => row);
            return [key, { ...data, rows }];
          }),
        ) as Record<AnnualComparisonKey, ReturnType<typeof annualComparison>>}
      />
    </PageFrame>
  );
}
