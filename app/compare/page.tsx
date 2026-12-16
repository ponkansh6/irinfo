import s from "./panel.module.css";
import { comparison } from "@/lib/data/ma-comparison";
import Panel from "./panel";
export const metadata = { title: "4期移動平均の比較 | IR情報" };
export default function Compare() {
  return (
    <main className={`page ${s.page}`}>
      <a href="/" className="backLink">
        企業一覧に戻る
      </a>
      <h1 className="pageTitle">4期MA比較</h1>
      <p className="pageLead">
        直近4四半期の移動平均を比較します。
        <br />
        2024年1〜3月＝100（指数110は＋10%）
      </p>
      <Panel rows={comparison()} />
    </main>
  );
}
