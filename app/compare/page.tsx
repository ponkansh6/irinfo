import { comparison } from "@/lib/data/ma-comparison";
import Panel from "./panel";
export const metadata = { title: "4期移動平均の比較 | IR情報" };
export default function Compare() {
  return (
    <main className="page">
      <a href="/" className="backLink">
        企業一覧に戻る
      </a>
      <h1 className="pageTitle">4期移動平均の比較</h1>
      <p className="pageLead">
        2024年1〜3月を100として、直近4四半期の平均を比較します。指数110は基準期比＋10%です。
      </p>
      <Panel rows={comparison()} />
    </main>
  );
}
