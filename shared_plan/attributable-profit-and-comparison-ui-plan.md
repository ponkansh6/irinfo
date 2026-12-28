# 親会社帰属利益の長期データ追加と4期MA・長期比較の操作統一

起点は `f01ed4e`。この文書は後続の実装担当向け。現段階では実装・数値収集・仕様変更なし。

**確定した範囲**　親会社帰属利益を長期比較と4社の個社ページに追加する。4期MA・長期ともに指標の切替を最優先し、企業選択は二次操作にする。比較期間中に一度でも赤字があれば、その会社の当該利益の比率を全期間で除外し、実額は残す。

## 1. 着手手順と現状

- [ ] 単独作業。`git status --short` で既存差分を控える。AGENTS.md、既存画像、mobile-ma-review/ を巻き込まない。
- [ ] `~/.codex/skills/tdd/SKILL.md` と `~/.codex/skills/frontend-design/SKILL.md`、後者の `references/anti-slop.md` を読む。コードを書く前に `node_modules/next/dist/docs/` 内の layouts-and-pages、server-and-client-components、css のガイドを読む。
- [ ] `openspec/config.yaml`、`openspec/specs/irinfo/spec.md` の4期MA・長期比較・個社利益・赤字判定を読む。末尾の関連テストを先に実行し、既存失敗を記録。変更前の /compare をPC・スマホで撮り、同じ操作で変更後と見比べる。
- [ ] `app/compare/page.tsx` がサーバーで comparison() と annualMetricKeys 全件の annualComparison(key) を生成。ComparisonView は期間をラジオで切り替え、長期を初回だけ遅延マウントし、その後は hidden で両パネルを保持する。この仕組みを残す。
- [ ] `lib/data/ma-comparison.ts` に既に `netIncomeAttributableToOwners` がある。MAを二重登録しない。長期側は現在、人件費・売上高等・営業利益・営業費用・設備投資額の5項目。帰属利益を営業利益の直後に追加し6項目にする。比較名は「親会社帰属利益」、キーはMAと同じ。ページ冒頭の列挙も同期する。

## 2. テクニカルキーポイント — 年次実績

### 2.1 一次資料を確定する

- [ ] NTT・楽天グループ・KDDI・ソフトバンク株式会社の連結通期。2014年度から既存最終年度（起点では2025年度）までの4社×12枠を点検する。3月決算の2015年3月期と12月決算の2014年12月期は同じ2014年度。periodId は決算年4桁で持ち、比較の年度変換は annual-comparison.ts の fiscalStartYear に一任する。
- [ ] `lib/data/companies/annual-financials.ts` の各社 reports を入口に公式有報・訂正報告書・決算短信を開く。連結損益計算書の親会社の所有者または株主に帰属する当期利益・損失を採る。非支配持分込みの当期利益、包括利益、営業利益、調整後利益、Q4単独、4期MAは不可。既存の各社 quarterly ファイルの通期累計と重なる期は照合し、不一致は訂正・組替・単位・列を調べてから確定する。
- [ ] NTTの会計基準変更、KDDIの訂正、ソフトバンクの遡及修正と開示開始、楽天の損失符号を各資料で確認。年ごとに会社・決算期・資料名・URL・実取得日・頁/表名・当期/比較期・原科目・原単位・原数値・採用版を追跡できるようにする。既存の固定 RETRIEVED_AT を新たな取得日に流用しない。必要なら新系列専用の reports / reportDetails / note を渡し、他系列の出典を上書きしない。
- [ ] 未開示は理由付き null。ゼロは 0、赤字は負値。取得失敗は未確認として再調査し、確定扱いしない。推計・年換算・補間は行わない。実資料の照合前に本番値や期待値を作らない。

### 2.2 変更順

1. `lib/data/companies/annual-financials.ts` の annualFinancialKeys に正式キーを追加。AnnualFinancialInput と AnnualFinancialRecord に短い内部名 `attributableProfit: number | null` を追加。既存の income は営業利益専用。全呼び出し元とテスト用入力も明示的に更新する。
2. normalizeAnnualFinancialRecords では convert を通して百万円に一度だけ換算する。buildAnnualFinancialSeries では既存の base と pointsOf を利用し、正式キーから r.attributableProfit を読む。Math.abs や normalizeCapex は使わない。営業費用の算式を維持する。
3. company の設定、fromColumns の引数・長さ計算・入力生成、各社定義に帰属利益列を通す。配列は古い決算期から並べ、途中の欠測を明示する。配列長と先頭・中間・末尾の年度対応をテストし、欠落で後続が1年ずれないようにする。
4. `lib/data/annual-metrics.ts` の annualMetricKeys と annualMetricLabels を更新。AnnualMetricKey は AnnualFinancialKey から広がる。annualComparison の findAnnual は既存の annualFinancials[metric] を使う。人件費だけを正値にする amountFor を維持。クライアント側から会社データ一式を実行時 import しない。
5. `components/earnings-summary/earnings-summary.tsx` で営業利益と同じ分岐位置に帰属利益の item.key を追加し、既存 item に annual を付ける。company-registry.ts → app/companies/[slug]/page.tsx の既存経路を再利用。既存の #netIncomeAttributableToOwners-chart、四半期・4期MA、利益要因の内訳、営業利益のNon-GAAPを壊さない。`components/metric-chart/quarterly-chart.tsx` で年間推移の表・負値・出典を確認。全欠測なら追加タブを出さない。

### 2.3 比率と赤字の判定

確定要件。営業利益と同じ扱い。実数には損失を残す。除外対象はその会社の当該指標の比率系列だけ。期間判定は両画面で独立させる。

| 条件 | 4期MA | 長期 |
|---|---|---|
| 基準 | 暦年2024年1〜3月の4期MA＝100 | 全社に非欠測値のある最初の年度＝0%。赤字を避けて基準年を後ろへずらさない |
| 基準欠測 | 既存の valid 判定を維持し両モードの候補から外す | 共通年度なしなら実数だけと理由を表示 |
| 基準が0以下、または対象期間に負値あり | base と全 index を null。対象期間のMA値で判定 | reason を設定し全 index を null。通期値で判定 |
| 正の基準後に0または欠測 | 0は指数0、欠測は線を切る | 0は−100%、欠測は線を切る |

- [ ] `lib/data/ma-comparison.ts` の row で2利益指標に excludeIfNegativeInPeriod を渡す。`lib/data/ma-index.ts` は現状「営業利益」固定なので、指標名を渡せるようにする。基準欠測→ゼロ→負→途中赤字の理由優先順を維持。基準より前のMAや単独四半期で判定しない。
- [ ] `lib/data/annual-comparison.ts` は2利益指標の判定を1か所にまとめ、baseYear 探索、hasNegative、reason、index 算出の全分岐に適用。reason があれば index を作らない。基準は選択会社や検索で再計算しない。内部は100基準、AnnualChart と表の change でのみ100を引く。MA指数110と長期+10%を混同しない。
- [ ] panel.tsx の末尾案内と annual-panel.tsx の比較対象説明を更新。帰属利益で「営業赤字」「売上高・営業収益の連結実績」が出ないこと。対象外の社名、理由、実数で確認できる旨を選択欄近くにも表示する。

## 3. 比較UIの完成像 — 指標は常に見えて1回で切り替わる

1指標×複数社を維持する。完了条件は **企業選択を閉じたまま、任意の指標名を1回クリック／タップすればグラフと数値が変わること**。MAの現状は「比較項目を選ぶ」→select→項目、長期はselect→項目。どちらも同じ常設のラジオグループに置き換える。企業選択を開く頻度が低いので、その分の高さを指標一覧に使う。

### 3.1 配置案

```text
比較期間    ◉ 4期MA比較   ○ 長期比較
指標
[売上高・営業収益] [営業利益] [✓ 親会社帰属利益] [営業費用] [設備投資額]
[売上原価] [販管費] [法人税等] [EBITDA] [EBITDA償却費等]
[企業を選ぶ（4社）▾]                       [指数比較] [実数比較]
親会社帰属利益    2024年1〜3月＝100
選択4社・表示3社    対象外の社名と理由、実数への案内
凡例 → グラフ → 参照期と表 → 全期間表 → 定義・出典
```

- [ ] 長期は共通5項目を同順に並べ、2段目は人件費のみ。MA固有5項目はMAだけ。上図は配置例で、表示社数は実データから導く。候補の有無は会社の選択・検索・比率適格性に連動させない。長期では全6項目、MAでは現行 valid に存在する全キーを選べるようにする。
- [ ] `app/compare/metric-picker.tsx` を共通化。props は期間別の一意な name、選択中の key、選択肢（key, label, shortLabel, 実数専用か）、onChange。fieldset＋legend「指標」と native radio＋label を使用。ラベル全体を押せる形にし、選択中はチェック・枠・背景で区別。矢印で即切替、Tabで次の操作へ移れる。input を display:none にしない。グラフへフォーカスを飛ばさず、選択後も同じ位置に保つ。
- [ ] `app/compare/panel.module.css` の .periodSwitch、.bar、.panel と既存の色・罫線・角丸に合わせる。PCは共通5列と固有行。760px以下は3列を基本に「売上・収益」「営業利益」「帰属利益」「営業費用」「設備投資」など短縮し、狭い場合は2列か2行折返し。長い指標は正式名を含むアクセシブル名と選択後の見出しで補う。EBITDA算出用の減価償却費等は意味を落とさない。タップ高は目安44px。指標を横スクロールや「もっと見る」に隠さない。余白・改行を調整し390px幅でも選択結果がすぐ見えるようにする。
- [ ] `app/compare/company-picker.tsx` はMAのPC details、スマホ dialog、検索、全追加／全削除、完了、会社色を土台に両期間で共用。「企業を選ぶ（N社）」だけを閉じた状態に残す。指標はこの中に置かない。既存 useCompact に合わせ、Esc・完了で起点へフォーカスを戻す。検索は企業名と証券コード。AnnualRow に ticker を CompanyPageEntry の company.ticker と同じ型で渡す。検索0件では一括操作を隠す。検索中の一括操作は該当社だけ。検索でグラフ自体は絞らない。
- [ ] 両方で企業ボタン、比較方法タブ、見出し、尺度、対象外理由、凡例、図、参照表を同じ順に置く。長期の常設チェック一覧は撤去し、MA同様に選択中の凡例を表示。PCは凡例から解除可能、スマホは短縮社名。styleRows / Swatch / chart-view-tabs.module.css / Plot を使い、指標を変えても同じ企業色にする。独自のインライン余白を整理する。
- [ ] タブは比率側→実数比較の順。MAは「指数比較」、長期は「増減率比較」。長期の「実額比較」は「実数比較」に合わせる。基準100と0%の違いは尺度に残す。初期はMA指数、長期実数。長期で canIndex=false なら実数だけと理由を表示し、復帰時は以前の希望モードを戻す。MAの実数専用指標は選択肢でも明示し、指数側が空でも実数タブへ到達可能にする。Home/End・矢印・tabIndex・aria-controls を見た目の順に合わせる。
- [ ] 指標名は0社でも残す。「比較する企業を選んでください」と選択ボタンを表示。全社が比率対象外の場合は理由と実数への操作を示す。選択数と描画数を区別。見出し、単位、凡例、図、参照表、全期間表、注記、出典を同じ描画対象から更新。以前の指標の線・値・出典を残さない。

### 3.2 状態管理と実装上の落とし穴

期間間の引継ぎは追加要望がないため既存仕様を維持する。MAと長期でそれぞれ前回の指標・企業・比較方法・参照期を保持する。共通化するのは操作部品。初回長期は人件費、初回MAは売上高・営業収益。

1. `app/compare/panel.tsx` は選択値を日本語の r.metric から Row["key"] に変更。候補を valid からキー単位で重複排除し、表示名は r.metric から得る。既存 changeMetric の remembered＋unavailable → slug で次の行を探す経路を残す。見出し、注記など表示名に依存する条件も全検索する。初期4社の抽出は初期キーと一致させ、テスト等で売上がなければ先頭候補へ。空配列でも例外にしない。
2. `app/compare/annual-panel.tsx` は AnnualMetricKey と datasets[metric] を維持。旧selectと企業欄を共通部品に置換。選択の正本は selectedSlugs。指標で変わる行IDを保存しない。選べない企業は一時的に非表示、手動解除は復活させない。検索なしの全削除は一時非表示分も消す。全追加は現在の候補を重複なく追加する。
3. 指標を替えたら検索語のみクリア。企業の絞り込み、全解除、比較方法、参照期を維持。参照先が範囲外なら最新期、範囲内の欠測は「データなし」。比率対象外を選択状態から削除しない。指標変更で Panel 全体を key 付き再マウントしない。即時反映に送信ボタン・API・永続化は不要。
4. `comparison-view.tsx` の hidden はDOMに残る。radio の name は ma-metric / annual-metric と分ける。同じ name だと隠れた側のチェックが外れる。id、dialog、tab→tabpanel の参照先も期間別にする。既存の比較期間ラジオとは別グループにする。

## 4. TDDの実行順

各行をさらに1ケースずつ処理する。対象の既存テストファイルへ追加し、`pnpm exec vitest run <ファイル> -t '<テスト名>'` で期待と実際の差を確認 → 最小実装 → 同じコマンドでGreen → 関連テスト → 重複整理 → 再実行。import失敗やテスト未検出はRedに数えない。以下の例示値はテスト専用。

| 順 | tests/ 配下 | Redで示す差とGreenの条件 |
|---|---|---|
| 1 | unit/annual-financials.test.ts | 営業利益8億、帰属利益−2億を同年に入れ帰属利益−200百万円。0、null、抜け年、重複年、非有限、端数換算を別々に確認。既存の営業費用は変わらない |
| 2 | unit/company-registry.test.ts | 4社の各決算年と出典を一次資料の照合表に突合。各社の初期・中間・最終期、赤字・訂正・欠測を固定値で確認。実装配列をそのまま期待値に使わない |
| 3 | unit/annual-comparison.test.ts | 3月と12月の対応、基準を全社共通に固定。A=[100,−1,120] は全index欠測で実額保持、B=[100,0,110] は指数100,0,110。基準0、基準負、途中null、共通年なしも独立確認 |
| 4 | unit/ma-comparison.test.ts | 基準正→途中赤字→黒字で帰属利益だけ全指数除外。基準前だけ負、単独Qだけ負でMAは正、営業利益だけ負などを区別。理由に正しい指標名。従来の営業利益・他指標を回帰確認 |
| 5 | components/company-page.test.tsx、rakuten-page.test.tsx、quarterly-chart.test.tsx | 各社の帰属利益チャート内で年間推移へ切替。表の決算期、符号付き額、出典、比較との一致、四半期とMAへの復帰を確認 |
| 6 | components/ma-comparison.test.tsx | 企業選択を開かず帰属利益radioを1回押す。選択、見出し、SVG、参照値、全期間表、出典まで変わる。赤字社が指数では消え実数で負値とともに戻る。営業利益へ戻して古い注記が消える |
| 7 | components/annual-comparison.test.tsx | 初回人件費→帰属利益→売上→帰属利益。実数・増減率と参照年度を保持。指数110を+10%と表示。0社、全社除外、共通年度なしを分ける。MAと長期を往復して各radioと結果の一致を検証 |
| 8 | 上記2画面 | 2社選択→1社未対応の指標→元の指標で2社復帰。手動解除後は復帰しない。全削除→指標変更でも空。コード検索で1社のみ解除し他社は維持。スマホで企業ダイアログを閉じたまま連続して指標切替。長期初回表示後もMAのチェックを保持 |

旧UIを前提にする getByRole("combobox")、select の change、比較項目を選ぶ、実額比較、タブ順、見出し件数、指標数を検索する。変更する契約だけ新しい操作へ移す。参照年度selectは残す。テストは表示中の「指標」group 内で radio を探し、出力は表示中の tabpanel 内で確認する。既存テストの削除や単なる存在確認への弱化は避ける。

## 5. 仕様同期・完了判定

- [ ] 実装と同時に `openspec/specs/irinfo/spec.md` の Data Sources、Data Flow、Component Tree、Requirements を更新。現行の5項目列挙、選択ダイアログ内の指標、長期の企業欄、比較方法の名称・順、営業利益限定の説明を検索し整合させる。各要件に WHEN / THEN を記載する。
  - WHEN 個社の帰属利益で年間推移を選ぶ THEN 同一年度の長期比較と同じ符号付き実績、決算期、一次資料を確認できる。
  - WHEN どちらの期間でも企業選択を閉じた状態で指標名を押す THEN 1回で図・表・注記が同期し、選択企業と有効な参照期が維持される。
  - WHEN 比較期間中に帰属利益が一度でも負になる THEN その会社の比率を全期間から外し理由を示す。実数に戻すと損失を含む系列を確認できる。
- [ ] 実装前後と各段階で関連テスト。最後に全体ゲートを実行する。

```sh
pnpm exec vitest run tests/unit/{annual-financials,annual-comparison,ma-comparison,company-registry}.test.ts tests/components/{annual-comparison,ma-comparison,company-page,rakuten-page,quarterly-chart}.test.tsx
pnpm run typecheck
pnpm test
pnpm run build
git diff --check
git status --short
```

- [ ] 起点の package.json には lint、coverage、spec-refs、smoke-test 専用scriptなし。実装時に再確認し、利用可能なゲートを実行。未実行のものは理由を報告。仕様参照は `rg -n '帰属利益|4期MA|長期比較|実額比較|比較項目を選ぶ' openspec/specs/irinfo/spec.md app/compare tests` も使い差分と突合する。
- [ ] build後 `pnpm start` で /compare と /companies/{ntt,rakuten,kddi,softbank} の各URLを確認。1440・768・390・320pxで初期、長い指標名、帰属利益、空、赤字除外、企業選択、期間往復を実ブラウザで確認。両期間とも指標変更は1タップ、会社選択を開かない、連続変更で指標欄が動かない、キーボードで到達可能、横はみ出し・フォーカス消失・コンソールエラーなし。図をタップした期と表の値も照合。変更前後の画像と検証結果、未確認事項を記録する。
