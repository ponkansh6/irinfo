import s from "./panel.module.css";
import { comparison } from "@/lib/data/ma-comparison";
import { annualComparison } from "@/lib/data/annual-comparison";
import { annualMetricKeys, type AnnualMetricKey } from "@/lib/data/annual-metrics";
import ComparisonView from "./comparison-view";

export const metadata = { title: "4期MA・長期比較 | IR情報" };

export default function Compare() {
  return (
    <main className={`page ${s.page}`}>
      <a href="/" className="backLink">
        企業一覧に戻る
      </a>
      <h1 className="pageTitle">企業比較</h1>
      <p className={`pageLead ${s.lead}`}>4期移動平均と、年次の売上高・営業収益、営業利益、親会社帰属利益、営業費用、設備投資額、人件費を比較できます。</p>
      <ComparisonView
        rows={comparison()}
        annual={Object.fromEntries(
          annualMetricKeys.map((key) => [key, annualComparison(key)]),
        ) as Record<AnnualMetricKey, ReturnType<typeof annualComparison>>}
      />
    </main>
  );
}
