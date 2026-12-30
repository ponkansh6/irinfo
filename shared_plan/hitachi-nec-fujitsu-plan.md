# 日立製作所・NEC・富士通を追加する実装プラン

2026-12-30 作成。調査時点の HEAD は `4ae2409`。実装は `shared_plan` の保存後に開始した。以下は実装と検証の進捗を反映する。ユーザーから実装完了後のコミット・pushを追加で依頼されたため、この依頼では通常のGit hooksを通して実施する。

## 1. 完成条件と前提

「追加」は既存企業と同様にトップから決算概要を開き、同じ会社を比較画面でも追えることと解釈する。既存4社のデータ・相対順・色を維持し、依頼順に末尾へ追加する。表示名は次を提案。正式社名・コードは短信表紙と照合する。

|表示名|正式社名|slug / ticker（文字列）|詳細URL|
|---|---|---|---|
|日立製作所|株式会社日立製作所|hitachi / 6501|/companies/hitachi|
|NEC|日本電気株式会社|nec / 6701|/companies/nec|
|富士通|富士通株式会社|fujitsu / 6702|/companies/fujitsu|

- [x] `/` に7社。各行で銘柄・期・累計3指標・前年同期比・売上4期MAの推移を読み、行全体から該当社へ遷移できる。NECの正式社名も詳細または出典から確認できる。
- [ ] 各詳細で当期の概要、四半期と4期MA、利益要因、セグメント、費用、金融・税、資本、FCF、EBITDA、年間指標、見解・参考資料まで既存企業と同じ粒度を目指す。未接続項目は下記「未完了・制約」に記録し、未取得を未開示扱いしない。
- [x] `/compare` の4期MA（10指標）と長期（9指標）に新3社を登録。実数・指数、凡例・表・注記・出典・詳細リンクを既存ルールへ接続し、算出不能項目は欠測として扱う。
- [x] 新規専用ルート、画面の全面改修、指標の新設、実行時の外部取得、既存4社の決算更新は行わない。

### 実装済みの主な範囲

- 3社のトップ行、静的詳細ページ、決算概要、2024年度Q1〜2026年度Q2の四半期系列・4期MA、年次指標、資本、通常FCFと会社公表FCF、EBITDA、比較、参考資料を接続。
- セグメント構成比較と四半期利益を接続。四半期セグメント利益の表示期間は2025年度Q1〜2026年度Q2。NECはFY25の調整後営業利益からFY26のNon-GAAP営業利益へ指標定義が変わるため、境界をまたぐ4期MAを出さない。
- `tests/unit/new-company-segment-quarterly.test.ts` は、日立・NEC・富士通の値と単位を固定するRed/Greenで追加。NECの定義変更境界を跨ぐMAが欠測になることも検証する。

### 未完了・制約

- 日立は共通の営業利益を確認できないため、通常の営業利益ウォーターフォール、売上原価・販管費、ROICは欠測。会社公表の調整後営業利益とAdjusted EBITAを別系列で表示する。
- 四半期の売上原価・販管費はNECだけ接続。金融・税の四半期系列と人件費系列は3社とも未接続。富士通の四半期費用の収集・接続は未了。これらの未取得を会社の未開示とは扱わない。
- 四半期セグメント利益は2024年度分を含まない。NECはFY25とFY26で利益指標の定義が変わるため、比較注記と4期MA制限を維持する。

## 2. 着手時の確認と資料採取

1. 単独で進める。AGENTS.md、`~/.codex/skills/tdd/SKILL.md`、`~/.codex/skills/frontend-design/SKILL.md` とその `references/anti-slop.md` を読む。コードを書く前に `node_modules/next/dist/docs/app/getting-started/` の layouts-and-pages.md、server-and-client-components.md、css.md を読む。openspec/config.yaml と openspec/specs/irinfo/spec.md を確認する。
2. `git status --short`、`git rev-parse --short HEAD`、`pnpm run typecheck`、`pnpm test` で起点を記録。既存の AGENTS.md、画像、mobile-ma-review/ 等の変更には触れない。計画のチェック欄は実装と検証の範囲に合わせて更新し、部分実装や未取得は未完了・制約として残す。
3. 既存4月開始企業に合わせ、3社とも fiscalStart=4、当期は2027年3月期中間期（2026年度Q2、fy2026-q2、4〜9月累計）を対象とする。実装日が次の決算後でも既存の期間定義を無断で延長しない。
4. まず3社とも下記の公式入口から短信、説明資料、補足表、質疑、半期・有価証券報告書、訂正資料を探す。入口URLだけで済ませず、実際に読んだ資料のURLを各系列に紐付ける。

|企業|公式資料の入口|抽出時の注意|
|---|---|---|
|日立|[当期説明会](https://www.hitachi.com/ja-jp/ir/library/fr/webcast/261028/)・[過年度](https://www.hitachi.com/ja-jp/ir/library/fr/)・[前期短信](https://www.hitachi.com/content/dam/hitachi/global/ja_jp/press/files/2026/04/0427/2025_An.pdf)|調整後営業利益、Adjusted EBITA、EBIT、EBITDAを別項目として原表で識別。営業利益の扱いは下記を先に決める。|
|NEC|[当期短信へのリンク](https://jpn.nec.com/press/202610/20261028_01.html)・[前期短信へのリンク](https://jpn.nec.com/press/202604/20260428_01.html)|日本電気の連結を使う。営業損益、調整後、Non-GAAPの列を区別。親会社帰属利益も調整前の列を確認。|
|富士通|[決算短信・説明会](https://global.fujitsu/ja-jp/ir/library/finance)・[前期短信](https://global.fujitsu/-/media/Project/Fujitsu/Fujitsu-HQ/ir/documents/Financial_Results/FY2025/FY/2025FY-Financial-Results-ja.pdf)|非継続事業の組替に注意。継続事業の売上・営業利益と非継続事業を含む親会社帰属利益の範囲を明記。前年も同じ版で照合。|

5. 作業用の照合表を1行1観測で作る。列は会社、期間ID、連結範囲、原科目、内部キー、累計/単独/期末、原単位、原値、百万円換算、符号、資料名・URL・頁/表、実取得日、訂正・組替、計算式、検算結果。記載ゼロと空欄を区別。億円は100倍、十億円は1000倍。丸め差は根拠と採用版を注記。取得日に既存社の定数を流用しない。
   当期短信の直接URLは [日立](https://www.hitachi.com/content/dam/hitachi/global/ja_jp/press/files/2026/10/1028/2026_2Q.pdf)、[NEC](https://group.nec/assets/global/ja/about/ir/library/pdf/202610/2810-01-01.pdf)、[富士通](https://resources.global.fujitsu/prir/2026/10/2026Q2-Financial-Results-ja.pdf)。いずれも表紙の連結累計欄を確認済み。詳細な系列の採取・検算は未了。日立の表紙注記では営業利益に代えて調整後営業利益を採用している。
6. **日立の営業利益は登録前に判定する。** 連結損益計算書に比較可能な営業利益があれば採用。調整後営業利益しか確認できない場合は個社で原名称・定義付きの別系列にする。共通の営業利益は欠測とし、そこから導く営業費用・ROIC・利益要因も成立しない範囲を明示する。通常の営業利益として代用する仕様が必要なら、その点だけユーザーに相談する。調整後指標を一律にIFRSと表示しない。

## 3. テクニカルキーポイント

以下の会社別ファイルは原則 `lib/data/companies/` 配下。既存の softbank 系を構造の見本にし、会社固有の値・注記・日付・URL・事業区分をコピーしない。

|場所|実装時に確認する契約と落とし穴|
|---|---|
|lib/data/schema.ts、quarterly.ts、build-quarterly-company-series.ts|summary は累計、グラフは単独。累計からQ1はそのまま、Q2〜Q4は同年度の直前累計を引く。単独開示に再差分をかけない。欠測は既存型に沿いレコード省略または null。残高は差分にしない。|
|各社の `<slug>-quarterly.ts`|fy2023-q1〜fy2026-q2の14期を用意。個社表示はfy2024-q1から10期。fy2024To2026Q2Chart と既存ビルダーを再利用。comparisonHistory には前年度込みの metrics と cash を返し、2024年1〜3月（fy2023-q4）の基準MAを復元。通常MAの追加資料も渡す。|
|company-registry.ts、app/page.tsx、app/companies/[slug]/page.tsx|CompanyPageEntry の必須プロパティを確認。companyPageEntries が一覧、generateStaticParams、metadata、詳細検索の起点。ページを3枚複製しない。詳細の見出しIDとナビの出現条件を揃える。|
|lib/data/presentation-comparison.ts、components/presentation-comparison/presentation-comparison.tsx|AnyPresentationComparison と実行時スキーマ候補の両方に接続。別会社のURLを許容しない。lead、blocks、statement の整合、閉じた details と出典を検証。|
|ebitda.ts、ebitda-comparison.ts、lib/data/ma-comparison.ts|4社限定の条件が2か所ある。EBITDA行と比率計算の両方で同じ対応判定を使う。history、depreciation、出典を追加。既存の最後の分岐で楽天の資料が新社に入らないようにする。|
|annual-financials.ts、personnel.ts、lib/data/annual-selector.ts|年次は2015年3月期〜2026年3月期の12期。periodId は終了年文字列、比較は開始年2014〜2025。人件費はキー末尾 `-personnel` の annual から取得。年額を4等分して四半期実績にしない。|
|comparison-ratio-inputs.ts、lib/data/comparison-ratios.ts、annual-comparison.ts|四半期と年次の入力・定義注記を両方追加。期首用にfy2022-q4、年次は2014年3月末の残高も調査。期末現金・有利子負債・親会社持分は範囲を合わせる。算式は既存関数に集約。|

**欠測の伝播を先にテストする。** ebitda.ts の values は number[]、ebitda-comparison.ts は非null断言と加算、registry は ebitda 必須。欠測があれば入力から表示まで辿り、必要箇所だけ型・ガードを拡張する。中間期を配列から削って後続期をずらさない。全期未開示なら空配列の先頭参照、空グラフ、リンク切れを防ぐ。スキーマ全体の任意化、型アサーションでの回避、根拠のないゼロ補完は禁止。

## 4. TDDの実行順

まず日立を A〜E まで通し、NEC、富士通の順に同じ手順を繰り返す。共通処理は2社目で本当に同じ契約だと分かってから整理する。1チェック内でも観測結果ごとにテストを1つだけ追加する。各段階で仕様書の該当節も更新する。

例として A の最初は `tests/unit/hitachi-data.test.ts` に「日立の中間売上は短信の累計額と一致する」を書く。新規ファイルへの import 失敗を避けるため、まず既存の companyPageEntries を slug で検索するテストから始めてもよい。その場合は登録までを一度に実装せず、最初に登録の失敗を記録し、個々のデータ関数を下記の小さいテストで完成させて D で戻る。

```sh
pnpm exec vitest run tests/unit/hitachi-data.test.ts -t '日立の中間売上'
```

Red では期待値と実際の差を読む。未定義の会社、累計額の不一致などが対象。import・構文・環境のエラー、対象0件は解消して再実行。Green では最小変更後に同コマンドを再実行。Refactor 後に関連ファイル全体を再実行。最初から通った既存機能は回帰確認として記録。金額の期待値は原表から独立に手計算し、本体の配列や生成関数から作らない。

### A. 会社情報、累計概要、四半期

- [ ] `tests/unit/<slug>-data.test.ts` を追加。会社・コード・当期ID、主要3指標の累計と前年同期比、公式出典・取得日を1つずつ検証。`<slug>.ts` に Company、FiscalPeriod、EarningsSummary、Presentation を既存型で作る。数値だけでなく通貨、表示単位、当期と前年の期間を確認。
- [ ] `<slug>-quarterly.ts` の当期単独額を検証。識別用の架空例ではQ1累計120、Q2累計310ならトップ310、グラフ190。Q4は通期からQ3累計を引き、翌Q1はリセット。実データでも各社1期以上の独立期待値を固定。連続4期の合計と通期を照合する。
- [ ] 4期MAは先頭表示点に前年Q2〜Q4が必要。連続4値が10、20、30、40なら25。途中欠測なら欠測、0なら有効。表示10期と比較基準期の両方を検証。Q2累計をそのまま平均に入れたケースも落とす。

### B. キャッシュフロー、利益要因とセグメント

- [ ] `tests/unit/company-fcf.test.ts` と各社データテストで、営業CFと取得支出の対象行を固定。取得支出は正の金額に変換し通常FCFは営業CF−設備投資額。営業CF90、設備投資110なら−20。投資CF全体との取り違えを防ぐ。`company-fcf.ts` の会社開示FCFは公式の単独または通期列だけを採用し、累計差分で作らない。未開示は status=unavailable と根拠資料を渡す。
- [ ] `<slug>-expense-quarterly.ts`、`<slug>-earnings-adjustment.ts`、`<slug>-capital.ts` で売上原価、販管費、純金融費用、法人税等、負債・持分を接続。費用超過を正、還付や収益超過を負とする。利益要因は原表の始点・終点に一致し、調整額を二重計上しない。既存社固有のリース推計を流用しない。capital-chart.ts の buildCapitalChartSeries に範囲と出典を渡す。
- [ ] `tests/unit/<slug>-segment-quarterly.test.ts` で前年同期と当期の区分、順序、消去・全社調整、利益指標名、合計を検証。`lib/data/segment-composition.ts`、`<slug>-segments.ts`、`<slug>-segment-quarterly.ts` と registry の SegmentCompositionView のキー型を同期。組替前後は会社が再表示した範囲だけ接続。欠測を埋めるために別区分を合算しない。

### C. 年次、EBITDA、見解

- [ ] `tests/unit/annual-financials.test.ts`、`annual-selector.test.ts` で最初と最後の期、欠測1期、営業費用＝売上−営業利益、人件費の符号と単位を確認。年次の原表値とチャートの表示符号は既存の変換箇所を確認して一度だけ変換する。四半期人件費がなければ registry の kddiPersonnel と同様に年次だけ渡す。
- [ ] `tests/unit/ebitda.test.ts` で会社公表値・定義と算出用の減価償却費等を別々に照合。算出系列は根拠のある構成項目と式を明記し、会社公表値と区別。単位・履歴・欠測と出典の会社一致を検証。Adjusted EBITA を EBITDA に入れた場合に落ちる値を選ぶ。
- [ ] `<slug>-presentation-comparison.ts` に当期の2観点を作成。グラフと重複しない事業要因を要約し、質疑は投資家の関心、会社回答、前提・留保を区別。意見を会社発言として書かない。`tests/unit/presentation-comparison-data.test.ts` で正しい資料の受理と他社URLの拒否を確認。AnyPresentationComparison は現状ジェネリックなので不要な型変更を避ける。

### D. 登録と画面接続

- [ ] `tests/unit/company-registry.test.ts` の4件固定を現在追加中の社まで明示し、最終的に ntt → rakuten → kddi → softbank → hitachi → nec → fujitsu の順と一意性を検証。既存社の参照同一性テストは残す。registry に実データを結線し、各 entry の slug と company.slug、period と summary.period を一致させる。
- [ ] `tests/components/home.test.tsx` では registry のループだけに依存せず表1の3組を明示。行内でコード、累計表示、遷移先を検証。`tests/components/company-page.test.tsx` と softbank-page.test.tsx を参考に新3社の詳細を実際の params で描画。静的パラメータ、タイトル、見出し、単独値、参考資料を照合。不明slugの404も維持する。
- [ ] `tests/components/earnings-navigation.test.tsx`、`ebitda-page.test.tsx`、`fcf-chart.test.tsx`、`presentation-comparison.test.tsx` でナビの全リンク先が1つずつ存在すること、閉じた見解を開くとその社の本文と出典が読めることを確認。欠測時は固定ナビも確認する。

### E. 比較への接続

- [ ] `tests/unit/ma-comparison.test.ts` で各社の基準MAと当期MAを照合。基準が有効なら指数100。EBITDAと減価償却費等の行が存在し、出典に楽天のURLが入らないことを確認。4社限定の2分岐を直す際は既存社の値と資料も再検証。
- [ ] `tests/unit/comparison-ratios.test.ts` と両期間の比較テストで、ROIC＝営業利益×0.7÷期首期末平均投下資本×100、純利益率＝親会社帰属利益÷売上×100、ネットデット/EBITDA＝（有利子負債−現金）÷EBITDA を手計算。四半期のフローは4期MA×4、期首は前年同四半期末。分母非正・入力欠測は null、ネットキャッシュの負値は保持。指数除外が実数を消さないことも確認。
- [ ] `tests/unit/annual-comparison.test.ts` で年度ずれと基準年を検証。新社の欠測を理由に既存社の期間を切らない。`tests/components/{ma,annual}-comparison.test.tsx` で実数→指数→長期→4期MAの往復後も選択、表示値、凡例とリンク先が一致することを確認。固定の件数・配列・社名列挙は意味を読んで更新し、四半期数の4を置換しない。

## 5. frontend-design とブラウザ確認

- [ ] 既存の表形式、余白、数値の桁揃え、フォント、開閉操作を保つ。`components/company-colors.ts` に3色を追加。既存4色を固定し、白背景で線と凡例を見分けられる色を実画面で選ぶ。色以外にも社名・表・フォーカス時の値で判別できること。
- [ ] 1440 / 768 / 390px でトップ→各詳細→比較→詳細の順に操作。7行の矢印・コード・期間、負数と長い金額、7社凡例の折返し、ツールチップ端、出典長文を確認。意図した表内スクロール以外の横はみ出し、重なり、欠落を修正。データ追加だけで収まる箇所のCSSは変更しない。
- [ ] Tab、Enter、Space、タッチで該当するリンク・切替・開閉を操作し、フォーカス表示と移動先を確認。モバイルでは最下行の富士通も操作。新3社のうち最低1指標ずつ原表→画面の表示変換まで照合。既存4社も巡回し、console エラーと hydration 警告を確認。証跡は既存の未追跡画像と分ける。

## 6. 仕様同期・完了ゲート

各段階で `openspec/specs/irinfo/spec.md` の Data Sources に資料・取得日・単位・調整範囲、Data Flow に累計差分と比較履歴、Component Tree に実際の表示条件、Requirements に変更後の契約を反映。各要件に最低1つ WHEN / THEN を記載する。例を以下に示す。

- WHEN トップでNECの行を開く THEN 6701の中間期の詳細が表示され、累計と単独の対象期間が分かる。
- WHEN 日立で比較可能な営業利益が得られない THEN 共通営業利益は欠測となり調整後指標の原名称と根拠が読める。
- WHEN 富士通の2026年3月期を長期比較で見る THEN 2025年度の位置に表示され、対象事業の注記を参照できる。

```sh
rg -n 'softbank|Softbank|4社|四社|toHaveLength\(4\)' app components lib tests openspec/specs/irinfo/spec.md
pnpm exec vitest run tests/unit/company-registry.test.ts tests/unit/ma-comparison.test.ts tests/unit/annual-comparison.test.ts tests/unit/comparison-ratios.test.ts tests/components/home.test.tsx tests/components/company-page.test.tsx tests/components/ma-comparison.test.tsx tests/components/annual-comparison.test.tsx
pnpm run typecheck
pnpm test
pnpm run build
git diff --check
git status --short
```

- [ ] package.json とCIを再確認。調査時点で lint、coverage、spec-refs、smoke-test の専用スクリプトはない。利用可能なゲートは実行。未構成なら未実行と明記し、変更分岐とテストの対応、仕様内パス・URL・取得日・社数の照合、ビルド後の `pnpm run start` でトップ・7詳細・比較の200と未知社404、上記ブラウザ検証を記録する。
- [ ] 差分と未追跡の新ファイルを確認。引継ぎには各社の対象期間、未開示と未取得の区別、計算式、Red/Green のコマンドと結果、残る制約を記載。既存変更を巻き込まず hooks を有効に保つ。ユーザーの追加依頼により通常フック付きのコミット・pushまで実施する。

### 実装時の検証記録（2026-12-30）

- 実行済み: `pnpm test`（64 files / 489 tests passed）、`pnpm run typecheck`、`pnpm run build`、`git diff --check`。
- TDD: 新3社の四半期・年次・EBITDA・セグメント・見解などのデータ契約を単位テストで固定。`pnpm exec vitest run tests/unit/new-company-segment-quarterly.test.ts` のRedでNEC FY25 Q2のITセグメント値が42,200百万円（累計値の再差分）となり、原表の単独値78,900百万円と不一致。公式表の列を確認して単独値へ修正後、同コマンドがGreen。追加したregistry整合性テストも全テストで通過。
- ビルド後HTTP確認: `/`、`/compare`、既存4社と新3社の詳細がすべて200、`/companies/not-real` は404。
- ブラウザ確認: 1440pxのトップ一覧で7社を表示、390pxの企業詳細で横はみ出しがないこと、768pxの詳細表示を確認。スクリーンショットは `/tmp` に置き、既存の未追跡画像に触れていない。
- `package.json` に lint、coverage、spec-refs、smoke-test の専用スクリプトはない。これらは未実行。通常のlint相当は未構成で、typecheck・test・build・HTTP smokeを実行。
- 未完了範囲: 日立の共通営業利益・営業費用・ROIC、NEC以外の新3社の四半期売上原価・販管費、3社の四半期金融・税・人件費、2024年度より前の新3社セグメント四半期系列。未取得データを会社未開示値やゼロとして扱っていない。
- ユーザー変更の `AGENTS.md`、既存の未追跡スクリーンショット群、`mobile-ma-review/` はこの作業の差分・コミット対象に含めない。
