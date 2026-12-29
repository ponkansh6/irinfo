# 年度表記の統一・個社の年間指標・会社開示の調整後FCF・グラフ説明の初期折りたたみ

2026-12-29。調査時の HEAD は 4cdc317、実装の起点は 30b3e58。第2〜6節は着手時の手順とテスト例。チェックは対応する機能の完了を示す。実装時に選んだ構成、開示値と検証結果は第7節に記録した。

## 1. 完了時に利用者ができること

- [x] トップ・個社・比較で3月決算の2026年3月期を「2025年度」と読む。四半期や中間期の区別も残る。
- [x] NTT・楽天・KDDI・ソフトバンクの個社ページの目次から「年間指標」へ移動し、1つの選択欄で6指標を切り替える。個々のグラフを探して「長期」を押す手順は廃止する。
- [x] FCFで会社が調整して公表した実績を、正式名称・対象範囲・期間・出典とともに確認できる。サイト独自の調整値は出さない。
- [x] グラフを開くとすぐデータが見える。必要なときだけそのグラフの説明を開ける。

**未指定部分の採用案**　楽天の12月期表記と公式資料名は維持。年間指標の初期値は売上高・営業収益。通常FCFの四半期と4期MAは維持。会社調整値は公表粒度のままFCF枠で扱い、年次だけの公表でも利用可能にする。比較ページの指標や算式は増やさない。一次資料で確認した範囲と収録結果は第7節を参照。

## 2. 開始手順

1. git status --short と git rev-parse --short HEAD を確認。AGENTS.md、既存PNG、mobile-ma-review/ 等の作業者差分を保持。単独作業。環境の /tmp が満杯なら df -h /tmp . を確認し、他者のファイルを消さず空きのある作業用領域を使う。
2. ~/.codex/skills/tdd/SKILL.md と ~/.codex/skills/frontend-design/SKILL.md、後者の references/anti-slop.md を読む。実装前に node_modules/next/dist/docs/app/getting-started/ の layouts-and-pages.md、server-and-client-components.md、css.md を読む。
3. openspec/config.yaml と openspec/specs/irinfo/spec.md の人件費・親会社帰属利益・年次財務・R3-FCF・比較・目次を読む。古い計画と食い違う場合は今回の要望と現行実装から判断。pnpm run typecheck と pnpm test で変更前の状態を記録。
4. 以下を A → B → C → D の順で実施。Cの資料調査だけは先に始めてよい。各節のテスト項目を一件ずつ Red → Green → Refactor。pnpm exec vitest run 対象ファイル -t 'テスト名' で期待と実際の差を確認し、最小変更後に同じコマンド、整理後に関連スイートを実行。設定エラーはRedに数えない。既存仕様を変えるテストは新しい観測結果に置き換え、他の回帰検知を維持する。

## 3. A・B のテクニカルキーポイント

### A. 年度は表示時に一度だけ変換

- [x] rg -n '年3月期|月期|yearGroups|rangeLabel|latestNote|periodId' app components lib tests で、画面用ラベル・結合キー・一次資料のタイトルに分類する。3月期の決算年 Y は Y−1 年度。既に fiscalYear が期首年の箇所はそのまま。fy2025-q4 は2025年度Q4。2027年3月期第2四半期は2026年度第2四半期。楽天の2025年12月期と既存の2025年度は保持。
- [x] lib/data/annual-comparison.ts の fiscalStartYear を確認。決算年と開始月から期首年を返す処理を必要なら軽量な共通関数へ切り出す。annual-financials.ts と personnel.ts の AnnualPoint.periodId は決算年文字列のまま。比較用 year は既に期首年。欠測の label が null でも横軸の年を失わない。ID、並び、期間の突合、実日付、URL、資料名、引用原文には置換を掛けない。
- [x] components/metric-chart/quarterly-chart.tsx は年次の横軸に periodId を直書きしている。短縮目盛と通常目盛、範囲、SVG title/desc、表、詳細一覧を同じ表示関数で揃える。四半期は quarterly-axis.ts と会社別の yearGroups の label/suffix を対で確認。グループ境界やQ番号をずらさない。segment-band-chart.tsx の改行判定も確認。
- [x] app/page.tsx、app/companies/[slug]/page.tsx の h1 と generateMetadata、業績概要、利益要因、見解の自作文、FCF、app/compare/panel.tsx のKDDI注記と比較の詳細を点検。静的な自作文中の期間範囲は両端を変える。全文一括置換は禁止。
- [x] Red例　tests/unit/annual-financials.test.ts と annual-comparison.test.ts で決算年2026の3月期と決算年2025の12月期が同じ比較年度に載る。tests/components/company-page.test.tsx、kddi-page.test.tsx、softbank-page.test.tsx、rakuten-page.test.tsx、quarterly-chart.test.tsx で表示・軸・表・原資料リンクを別々に検証。年度を二度引いた2024年度や旧目盛26を対象点で検出する。

### B. 年間指標を1か所に集約

1. **データの入口**　lib/data/annual-metrics.ts の annualMetricKeys と annualMetricLabels を共有。lib/data/annual-comparison.ts の findAnnual と findPersonnelAnnual を参考に、annualFinancials と expenseQuarterlySeries から選択用の系列を作る。会社レジストリ全体をクライアントへ import しない。比較用 amountFor は人件費を正にするため個社に流用しない。

| キー | 表示 | 維持する条件 |
|---|---|---|
| operatingRevenue | 売上高・営業収益 | 個社の科目名を図に反映 |
| operatingIncome | 営業利益 | 負値を維持、Non-GAAPを混ぜない |
| netIncomeAttributableToOwners | 親会社帰属利益 | 当期利益全体と混同しない |
| operatingExpenses | 営業費用 | 既存の売上等−営業利益、片側欠測は欠測 |
| capitalExpenditures | 設備投資額 | 取得支出の正値。FCF描画用の負値を使わない |
| personnel | 人件費 | 末尾 -personnel の annual。個社は負、比較は正 |

2. **置き場所**　app/companies/[slug]/page.tsx で FCF と見解の間に section と同順の SectionNav 項目を追加。h2 id="annual-metrics-heading" を「年間指標」にする。候補が0なら目次とセクションをともに省略。既存の free-cash-flow-chart などのリンクは保持。候補は非null実績が1点以上の系列。0は有効。欠測年は空白・表は「—」。先頭候補を初期値とする。
3. **操作**　components/earnings-summary/annual-metrics.tsx を小さい Client Component とする案。label「指標」と単一のネイティブ select を関連付け、選択キーだけを状態に持つ。選択中の系列から見出し・単位・期間・図・表・注記・出典を毎回導出。選択肢を6枚描画してCSSで隠さない。グラフ部分だけに指標キーを付けて再マウントし、選択欄のフォーカスを保ち、古い開閉状態や座標を残さない。
4. **描画**　年次専用系列の描画を period-bars.tsx に分離し、会社開示FCFと共有する。単独の「長期」タブと参照先のない tabpanel/aria-labelledby は付けない。chart-view-tabs.tsx の不要分を参照検索後に整理。四半期・4期MA・各社の利益切替を維持。
5. **移設元**　earnings-summary.tsx の主要3指標への annual 付与と年次専用の営業費用・設備投資額の描画を除く。人件費は元データを保持し、四半期表示用だけで annual を外し points が空の行を省く。KDDIの kddiPersonnel は points: []。レジストリから削除すると長期比較まで消える。ソフトバンク等の決算説明資料へのリンクが series.annual 条件に依存しているため、出典の有無で表示できるようにする。配列を絞る場合はMAとの対応をキーで確認する。
6. **Red例**　tests/components/earnings-summary.test.tsx、section-nav.test.tsx、各社ページと新規 annual-metrics.test.tsx。売上→人件費→設備投資額→売上で図は常に1つ、値・符号・出典が入れ替わる。KDDIで空の四半期人件費が出ず年間は選べる。全欠測、先頭欠測、0、候補なしを個別に検証。annual-comparison.test.tsx で比較の長期タブと初期選択を保持。

## 4. C・調整後FCFの出所を切り替える

### 4.1 収録判断を先に行う

- [x] 各社の既存 fcfSeries.sources とIRライブラリを起点に、掲載対象期間の決算説明資料・補足データ・訂正資料を開く。下表の各社について資料名、公式URL、取得日、ページ/表/列、指標原名、調整内容、連結範囲、実績対象期間、単独/累計/通期、原単位、符号付き原数値、訂正有無、採否理由を記録。未確認と明示的非開示を区別。数字やページ番号を推測しない。

| 会社 | 現行の調査起点（lib/data/companies/） | 注意 |
|---|---|---|
| NTT | ntt-quarterly.ts の getNttReceivablesBankAdjustedFreeCashFlowMovingAverageSeries | 債権・銀行項目をサイトで控除した系列を置換 |
| 楽天 | rakuten-quarterly.ts の getRakutenReceivablesFinancialAdjustedFreeCashFlowMovingAverageSeries、rakuten-fcf-financial-items.ts | 独自控除を廃止。非金融事業の範囲と12月決算を確認 |
| KDDI | kddi-quarterly.ts、company-registry.ts | 訂正前後を混ぜない。調整後EBITDAと区別 |
| ソフトバンク | softbank-quarterly.ts、softbank-presentation-comparison.ts | ソフトバンク株式会社を対象。親会社、通常の営業CF＋投資CFと区別 |

- [x] 会社自身が調整内容を明示して開示したFCF実績のみ採用。別名でも定義を確認し原名を表示。複数候補は会社が主要指標として扱う継続系列を優先し、同等で判断できなければ候補と定義を示して確認。通常FCF、予想、目標、調整項目だけの開示、サイト計算による補完は採用しない。
- [x] 単独四半期、上期累計、9か月累計、通期を別の期間として扱う。通期をQ4、上期をQ2単独として描かない。累計差分・4等分・独自4期MAは作らない。通期のみなら年度軸、累計は同じ累計期間同士を並べる。複数粒度があれば継続する通期を優先、別粒度を同一線で接続しない。定義変更時は変更箇所を明記し非連続部分を切る。
- [x] 採用値なしなら該当会社の調整タブを出さず、FCFの説明に確認範囲と「会社公表の調整後FCF実績を確認できませんでした」を記す。一部欠測は null とし線を切る。全社未確認なら調査の障害と未達を報告し、データ移行完了にはしない。

### 4.2 実装とテスト

1. lib/data/companies/company-fcf.ts に専用型 CompanyFcf を持たせる。会社公表名、定義、対象範囲、期間種別、単位、points、出典を持つ。点は期間ID・表示ラベル・値・出典参照・元値と原単位を追える形にする。通常の FcfMovingAveragePoint に架空の営業CFや設備投資額を埋めない。百万円換算は一度だけ（億円×100、十億円×1,000）。重複期間、非有限値、参照切れを検出する。
2. 会社別データ → company-registry.ts の earnings.companyFcf → page.tsx → EarningsSummaryView → components/metric-chart/fcf-chart.tsx と渡す。既存の調整2系列・scopeのpropsを置換。chart-view-tabs.tsx に会社開示用のモードを1つだけ設ける。通常系列の初期表示は維持。「調整後4期MA」の文言を残さない。
3. 会社開示モードは公表名、期間種別、単位、対象範囲を常時判別できる単系列。軸の範囲、目盛、凡例、SVG説明、表、注記、出典も選択系列を参照。通常モードの複数線や計算式を流用しない。1点だけでも値を読めるマーカーと表を用意。独自算出関数、専用定数、旧文言は rg で利用先を確認してから不要分のみ削除。lib/data/ma-comparison.ts の通常 cash 系列は維持。
4. Red例　tests/unit/rakuten-fcf.test.ts、ntt-data.test.ts、company-registry.test.ts と新規の会社開示値テスト。資料から独立に転記した期待値で採用各社の代表期・単位・符号・出典を照合。旧計算値と公表値が異なる例を使う。実例が無ければ合成fixtureと明記して分岐を検証。負値、0、欠測、通期のみ、資料なしを分ける。
5. tests/components/fcf-chart.test.tsx で通常→会社開示→通常を操作し、数値・期間・系列数・凡例・出典が切り替わり戻ること、会社開示なしで旧タブが出ないことを検証。実ページでも会社ごとに原資料と表示値を突合。

## 5. D・グラフ直前の説明を初期状態で閉じる

- [x] app と components の figure、svg、role="img"、グラフ呼び出し直前の兄弟要素を調べる。業績・事業別利益・構成比・費用・金融税・利益要因・資本・FCF・年間指標、/compare の4期MAと長期の双方を確認。デスクトップとモバイルで別DOMの利益要因も対象。
- [x] 算出方法、読み方、用語・補足文を既存の details/summary に集約。open を付けず、各図で独立して開閉。既に閉じている earnings-summary.tsx の説明、Non-GAAP注記等は再利用し二重に囲わない。quarterly-chart.tsx の annual.note や人件費の注記は既存の詳細に統合。グラフ後の出典や本文まで機械的に畳まない。
- [x] 見出し、選択欄、タブ、単位、対象期間、凡例、比較基準、除外警告、欠測・エラー、スクロール案内は常時利用可能にする。SVG title/desc、aria-describedby の参照先、読み上げ用表を消さない。説明を閉じてもグラフの寸法計測が動くよう図本体は外に置く。
- [x] Red例　説明本文のDOM有無だけでは判定しない。対象の details.open が false → summary操作で true → 再操作で false。他の図は閉じたまま。開閉後も値・選択・フォーカスを維持。比較の指標選択や企業選択まで畳まない。既存で通るケースは回帰確認と記録。

## 6. frontend-design の仕上げと検証ゲート

- [x] app/globals.css、既存の sectionTitle、quarterly-chart.module.css、app/compare/metric-picker.tsx の文字サイズ・余白・選択表現を先に確認。年間指標は見出しと選択欄を広い画面で横並び、狭い画面で縦並び。既存の図幅・色・数値桁揃えを維持。装飾カードや重複見出しを増やさない。長い親会社帰属利益の名称が切れない幅、明瞭なフォーカス、十分なタップ領域を確保。
- [x] 実装と併せて openspec/specs/irinfo/spec.md の Data Sources / Data Flow / Component Tree / Requirements を更新。個社の「長期」タブや独自調整を必須とする旧記述を置換。比較の長期仕様を維持。各要件に最低1件の WHEN / THEN を記す。例は以下。
  - WHEN 2026年3月期Q2を開く THEN 2025年度Q2と表示され公式資料名は原文のまま。
  - WHEN KDDIの年間指標で人件費を選ぶ THEN 同じ枠に負値の年次実績と対応出典だけが出る。
  - WHEN 調整後FCFが通期のみ公表される THEN 通期の公表値だけが表示され四半期推計は出ない。
  - WHEN 説明を1件開く THEN 他の説明は閉じたまま図と操作欄を使える。
- [x] pnpm run typecheck → pnpm test → pnpm run build → git diff --check。現行 package.json に lint、coverage、spec-refs、smoke-test 専用スクリプトはない。実装時に再確認し、利用できるゲートを実行。coverage は対応プロバイダがある場合に pnpm exec vitest run --coverage。未整備・実行不可のものは理由と代替確認を報告。仕様参照は rg で旧文言・関連要件・実装・テストを照合。
- [x] pnpm run start で /、4社の /companies/[slug]、/compare を実ブラウザで確認。1440・768・390pxで目次ジャンプ、年度境界、6指標の往復、FCF切替、説明の初期状態とキーボード操作を確認。ページ全体の横溢れ、目盛の重なり、重複id、空図、コンソールエラーを直して再確認。比較の実額/比率、四半期MA、出典リンクを回帰確認。
- [x] git status --short と git diff で範囲を確認。完了報告に4社別のFCF採否・期間・根拠、Red/Greenの結果、検証コマンド、未確認事項を残す。

## 7. 実装と検証の記録

### 技術上の判断

- 3月決算の四半期は期首年をそのまま使う。個社の年次と比較の年度軸は `lib/data/annual-selector.ts` の `fiscalStartYear` を共有する。楽天と原資料の題名は変えない。年度で表示するために年次IDを書き換えると比較の年が二度ずれるので注意。
- `AnnualMetrics` に候補だけを渡す。人件費の符号は比較でだけ正にする。KDDIの空の四半期系列は年次の参照元として残し、描画時に除く。選択欄は再マウントせず、選択中の `PeriodBars` だけにキーを指定した。
- 会社開示と通常FCFを別に管理し、通常の四半期・4期MA、比較の計算を維持した。会社開示は各社の原単位の数値を `company-fcf.ts` に転記し、億円だけ100倍して百万円に統一する。6期以内は棒の端にも実額を表示する。
- 比較基準差や集計範囲などの説明は `ChartGroupHeading` の閉じた詳細欄に集約した。選択欄、単位、期間、比較での除外理由は独立して利用できる。静的HTMLでも棒のSVGタイトルが空にならないよう、期間と金額を1つの文字列で渡す。

### 会社開示FCFの採否

2026年12月29日に確認した。原表の列、調整内容、単位、URLは [仕様書の Data Sources](../openspec/specs/irinfo/spec.md) と [各社のデータ](../lib/data/companies/company-fcf.ts) に記録した。

| 会社 | 採用期間と原単位の実績 | 参照箇所 |
|---|---|---|
| NTT | 2024年度 1,716億円、2025年度 −4,039億円 | 2025年度決算説明資料34ページ。住信SBIネット銀行の連結影響、2024年度の休日影響を除く |
| ソフトバンク | 2024年度 4,365億円、2025年度 6,092億円 | 2026年3月期決算短信 PDF 23ページ。LINEヤフーグループ・PayPay等を除く調整後FCF |
| KDDI | 2025年度Q1〜2026年度Q2の順に620、243,645、−72,243、282,519、11,530、277,138百万円 | 2027年3月期第2四半期決算詳細資料3ページ。auフィナンシャルホールディングスを除く基礎FCFの単独四半期列 |
| 楽天グループ | 会社補正済みの実績を確認できず、通常の四半期と4期MAだけを表示 | 2024年・2025年の12月期通期と2026年12月期Q3の決算データシート等。確認範囲を明記し、非開示とは断定しない |

### 検証した範囲

- Vitest 51ファイル427件が成功。V8による行カバレッジ96.05%、分岐85.74%。型チェック、Oxlint、Next.js本番ビルド、差分チェックが成功した。検証用パッケージは一時領域に置き、プロジェクトの依存関係は変更していない。
- OpenSpec の147要件に WHEN と THEN があり、参照先64件が存在する。旧計算名の削除、実装と仕様書での4社の資料URLの一致を確認した。
- Chromium の320・390・768・1440px幅でトップ、4社、比較の計24画面を確認。年間指標は112回選択し、FCFは16回確認した。開閉、年度、原資料リンク、重複ID、ARIA参照、横溢れ、目盛の重なり、コンソールエラーも確認した。375px幅では通常のアニメーションとタッチ操作で4社の図を確認した。
