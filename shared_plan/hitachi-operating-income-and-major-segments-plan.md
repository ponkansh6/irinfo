# 日立製作所の営業利益比較と売上高10%以上のセグメント別グラフ・事業概要の注釈

2026-12-30 作成。main を fast-forward で pull した後の `8b04e01` を調査。今回は計画のみ。数値例はこの時点のリポジトリからの検算値であり、年次原表の新規転記は実装時に行う。

## 1. 実装前の準備

- [ ] 単独で作業する。`AGENTS.md`、`~/.codex/skills/tdd/SKILL.md`、`~/.codex/skills/frontend-design/SKILL.md` と同ディレクトリの `references/anti-slop.md` を読む。Next.js は `node_modules/next/dist/docs/app/getting-started/` の `layouts-and-pages.md`、`server-and-client-components.md`、`css.md` をコード変更前に読む。
- [ ] `openspec/config.yaml` と `openspec/specs/irinfo/spec.md` の日立、4期MA比較、長期比較、セグメント関連要件を確認。`git status --short`、`git rev-parse --short HEAD`、`pnpm run typecheck`、`pnpm test` で開始状態を記録。既存の AGENTS.md 差分、画像、mobile-ma-review/ は保護する。
- [ ] 各節のテストを一つずつ追加して対象ファイルを `pnpm test tests/unit/ma-comparison.test.ts -t "テスト名"` の要領で実行。Red の期待値と実際値を読み、最小実装後に同じコマンドで Green を確認。関連テストを通してから整理し再実行する。最初から通る既存動作は回帰確認と記録し、import エラーやテスト未検出を Red に数えない。

## 2. 日立の比較で守る定義

`/compare` の「営業利益」で日立を他社と並べる。ユーザー回答で確定。日立だけ会社公表の「調整後営業利益」を使い、4期MA比較と長期比較の両方で指標名と定義差を明示する。単独四半期と4期移動平均は既存の企業ページにも両方表示し、切替後の数値を検証する。比較画面に単独四半期モードを新設しない。

|用途|データと制約|
|---|---|
|比較の選択グループ|既存の `operatingIncome`。日立行の表示名は「調整後営業利益」。他社行の名称は維持する。|
|日立の連結値|会社公表の売上収益から売上原価・販管費を控除した指標。会社固有キー `adjustedOperatingIncome` を維持。|
|日立の事業別利益|Adjusted EBITA のまま。合算して連結の比較値を作らない。EBIT・EBITDA・税引前利益も使用しない。|
|共通指標と派生計算|日立の共通営業利益は欠測のまま。トップ、通常の利益ブリッジ、売上との差額による営業費用、ROICに調整後値を渡さない。独立開示の売上原価・販管費は維持。|

### 2A. テクニカルキーポイント — 暦年の基準期を一つ前から用意する

1. [ ] `tests/unit/ma-comparison.test.ts` で `comparison()` から `hitachi:operatingIncome` がちょうど1行返り、ラベル、基準値、先頭指数100、最新値、出典、アンカーが正しいことを順にテストする。現在は行がない。
2. [ ] `lib/data/companies/hitachi-adjusted-operating.ts` の14個の値は FY2023 Q1〜FY2026 Q2 **単独**、百万円。再差分・再換算しない。`buildQuarterlyCompanySeries` の共通オプションを同ファイル内にまとめ、企業ページ用には従来の `displayPeriods: periods.slice(4)`、比較用には `periods.slice(3)` を渡す。両者とも計算用の `periods` は14期全部を渡す。比較用のMAと出典を registry の `comparisonHistory` に任意の別フィールドとして渡す。共通の `metrics` 配列は変えない。
3. [ ] `lib/data/ma-index.ts` は暦年2024年1〜3月が基準。3月決算のため `calendar("fy2023-q4", 4)` が先頭。企業ページの先頭 FY2024 Q1 から渡すと指数が欠測になる。11点の先頭は (130500 + 194900 + 200200 + 230100) / 4 = **188925**、末尾は (317600 + 373500 + 294200 + 348900) / 4 = **333550**。Q2単独348900、短信上期累計643260とも区別。指数は丸め前の値で計算する。
4. [ ] `lib/data/ma-comparison.ts` の `comparison()` で、通常の行生成後、日立かつ比較用データあり、通常の同キー行なしのときだけ既存の `row` に比較キー、会社固有ラベル、比較用MA、公式補足資料、`adjustedOperatingIncome-chart` を渡す。既存の `income` 探索や比率計算に入力しない。`lib/data/companies/new-company-ebitda.ts` から共有している資料の該当シート・指標名を原表と照合。必要なら出典ラベルを専用化。
5. [ ] `tests/unit/hitachi-quarterly.test.ts` と比較テストで企業ページ10点、共通営業利益なし、日立の営業費用差額・ROICに有効値なし、他社の基準値不変を確認。日立を含まない entries から行を生成しない。

### 2B. テクニカルキーポイント — 年次データと指数の基準年度

1. [ ] `lib/data/companies/new-company-annual.ts` の `hitachiReports` 6資料を入口に、2015年3月期〜2026年3月期の各通期について会社公表の調整後営業利益を確認。短信になければ同決算期の公式補足資料へ進む。期末年、原表名・ページ、原文指標、原単位、原値、百万円換算値、URL、実取得日、組替の有無を記録。十億円は1000倍、億円は100倍。丸めた四半期値の合計で通期を補わない。確認不能期は null とし、資料がない年の値や取得日を作らない。
2. [ ] 新規 `tests/unit/hitachi-adjusted-annual.test.ts` に原表から独立に転記した先頭・中間・末尾の値、期の重複なし、各有効値に対応する出典をテスト。新規 `lib/data/companies/hitachi-adjusted-annual.ts` に比較専用の AnnualSeries を作り、registry の日立にだけ任意フィールドで接続。`hitachiInputs.income` と `annualFinancials.operatingIncome` は変更しない。
3. [ ] `lib/data/annual-comparison.ts` の `findAnnual` で日立の営業利益比較だけ専用系列を選択。`ratioSource` は変更しない。年次の periodId は期末年、`fiscalStartYear` で一度だけ年度に直す。2026年3月期 → 2025年度。行に表示用の指標名を持たせる。
4. [ ] `tests/unit/annual-comparison.test.ts` の「全年度が欠測の企業は他社の指数基準年度を失わせない」は全欠測の合成企業で維持し、実在の日立を除外する期待は新しい実データのテストに置き換える。現行の全社共通基準年度は2015年度。資料欠測で基準が動く場合は対象年度と他社指数の影響を明記し、既存の共通年度決定規則を守る。全欠測なら行を作らず未完として報告。赤字・ゼロ・欠測・実数のみの規則も回帰確認。

## 3. セグメント別グラフの対象

ユーザー回答により全7社の企業ページに10%以上の基準を統一する。既存のKDDI・ソフトバンクと同じく、最新構成期の売上高比率が10%以上の区分のみ「事業別利益」に表示する。判定に売上高を使い、描画する値は各社のセグメント利益の単独四半期と4期MA。構成比の帯グラフ・表・合計の照合には全区分を残す。生データは削除しない。

**現行26本 → 20本**。NTT 3、楽天 3、KDDI 2、ソフトバンク 4 は本数維持。日立 6→4（その他、全社及び消去を除外）、NEC 4→2（その他、調整額を除外）、富士通 4→2（ユビキタスソリューション、消去・全社を除外）。現時点で追加取得が必要な事業はない。新しい決算期に更新したときは再判定する。

|企業|10%以上の構成キー（資料順）|四半期側の対応・注意|
|---|---|---|
|NTT|ict、global、regional|順に totalIct、globalSolutions、regionalCommunications|
|楽天|internetService、fintech、mobile|内部取引等込み。モバイルは赤字でも対象|
|KDDI|telecomCore、personalGrowth|現行10%基準を保持。公表合計3,052,811を使用|
|ソフトバンク|consumer、enterprise、distribution、mediaEc|enterprise と distribution は各約13.60%。現行10%基準で残す|
|日立|digital、energy、mobility、industry|順に25.82%、33.18%、12.33%、26.28%。industry → connective|
|NEC|itServices、socialInfrastructure|調整額は構成側 corporate、四半期側 adjustments|
|富士通|services、hardware|継続事業の調整後営業利益|

### 3A. テクニカルキーポイント — 分母とキーの照合

1. [ ] `lib/data/companies/company-registry.ts` の `entry.earnings.segmentComposition.periods[1]` が当期。楽天はFY2026 Q3累計、他社はFY2026 Q2累計。前年、単独四半期、最大の期、通期予想で判定しない。対象は当期で一度決め、全表示期間に適用する。
2. [ ] 原則は同期間の外部顧客売上 ÷ 連結売上高。構成の `totals.revenue` とサマリーの `operatingRevenue` の期間・単位・差額を確認。KDDI は明細再合計3,052,813と公表合計に丸め差がある。楽天は `rakuten-segments.ts` の内部取引等込み合計2,272,728と `rakuten.ts` の連結売上2,006,118が異なる。楽天のみ既存構成と同じセグメント売上合計を分母とする近似判定と明記し、外部顧客売上比率と断定しない。分母を連結額にしても現状の対象3事業は同じ。
3. [ ] 最初のRedは `tests/unit/new-company-segment-quarterly.test.ts` の registry 出力。日立の単独系列のキー末尾が順に digital、energy、mobility、connective の4件となることを検証し、現行では other と corporate が余ることを確認。次の反復でMAも同順、NEC・富士通も表どおりとする。生データの検証は引き続き全区分を対象にする。
4. [ ] `lib/data/segment-quarterly-selection.ts` の既存 `selectSegmentKeysAtLeastTenPercent` を再利用。KDDI・ソフトバンクの既存テストを保持。新規 `tests/unit/segment-quarterly-selection.test.ts` で合計100000、売上9999・10000・10001 → 後二者のみ、分母0・非有限、負の利益でも対象、順序維持を確認。有限の正の分母を確認し、未丸めの比率で判定。「その他」も同じ式を使う。無効な分母は空配列とし、実データの整合テストでは明示的に失敗させる。
5. [ ] registry に渡す前の処理として同ファイルに純粋関数を追加。引数は当期の構成、会社別キー対応、元の単独・MA配列。選択した構成キーを上表で変換し、完全な系列キーにして両配列を同じ順で抽出。各配列を key で照合し、配列添字や部分一致で紐付けない。NTT、楽天、日立、NEC、富士通に適用。KDDI・ソフトバンクは元ファイルで同じ選択関数を使用済みなので二重に絞り込まない。registry を選択関数から import しない。元の `newCompanySegmentQuarterlySeries` は保持する。
   - [ ] 新規 `tests/unit/major-segment-coverage.test.ts` で7社の registry の単独・MA両方のキー配列が上表と**順序も含め完全一致**し、各対象が1本ずつ、単独に有効値あり、両者の periodId 列が同一であることを検証。期待値は本番の選択関数から生成しない。
   - [ ] 前年9%→当期10%で追加、10%→9%で非表示、全件対象外、重複、全点null、日立の connective だけ欠落するケースを分離する。対象の原系列が欠けるときは会社・期・キーを含むテスト診断を出す。0件なら事業別利益の空見出しと目次リンクを出さず、構成比は残す。
6. [ ] 不足が出た場合だけ該当する `lib/data/companies/*-segment-quarterly.ts` または `new-company-segment-quarterly.ts` に公式出典と単独値を追加。KDDIとソフトバンクの `as SegmentKey[]` はデータの存在を保証しない。型・labels・各期の値・出典を揃える。累計は同一年度内で差分、単独値はそのまま。4連続期未満や定義変更をまたぐMAはnull。日立の digital・connective・corporate はFY2024 Q4直後、NECはFY2025 Q4直後の境界を保存。直近2期だけのNEC新定義にMAを捏造しない。

### 3B. 各グラフに事業内容と主な構成企業の注釈を付ける

読者がグラフの事業名から「誰に何を提供しているか」「どの会社の事業を含むか」を把握できるようにする。第3節の全7社・20事業が対象。最新構成期の概要として表示し、過去の全四半期に同じ企業が含まれていたと誤解させない。

**原稿と出典**

- [ ] 第3節の表を作業リストにし、各社の対象期の決算短信「セグメント情報」、有価証券報告書「事業の内容」「関係会社の状況」、公式の事業紹介・組織再編資料を確認する。資料名、該当ページまたは節、URL、対象期、実際の取得日を記録。期末後の買収・売却を当期に含めない。資料間で区分が変わる場合、対象期の組替後の範囲を優先する。
- [ ] 「事業内容」は主要な顧客、商品・サービス、用途を平易な1〜2文で説明する。略称を言い換えただけの文や企業全体の説明の使い回しは避ける。「主な構成企業」は所属を確認できた代表的な会社名を原則1〜3社挙げる。必要に応じて会社ごとの担当事業を短く補う。ブランド名・サービス名と法人名を区別し、複数区分にまたがる会社は該当事業を限定して書く。
- [ ] グループ会社一覧だけから所属を推定しない。事業部主体と確認できれば「主な事業部門」として示す。企業も部門も特定できない場合は「対象期の公表資料では、主な構成企業を確認できません」と明記し、確認した資料を添える。事業内容自体の裏付けがない場合は未完として報告する。
- [ ] 書式例（角括弧は原稿作成時に置換）　「事業内容　[顧客]向けに[製品・サービス]を提供し、[用途]を支える。」「主な構成企業　[法人名]（[担当事業]）」「[対象期]時点　[資料名・該当ページへのリンク]」。実装時には各社の原文を要約し、数値の増減要因や投資判断はここに加えない。

**データの接続と表示**

1. [ ] `lib/data/quarterly.ts` の `QuarterlyChartSeries` に任意の `segmentOverview` を追加。型には `periodId`、`business`、主な企業・事業部門・確認不能のいずれかを表す判別可能な共用体、必要に応じた範囲変更の補足、1件以上の `SourceRef` を持たせる。表示する対象期名は構成データの `periodLabel` を再利用する。取得日と対象期を区別する。
2. [ ] 新規 `lib/data/companies/segment-overviews.ts` に完全な四半期系列キー別の静的原稿を置く。registry の10%判定後に単独系列をコピーして付与し、MAには複製しない。日立の `hitachi-segment-connective` と構成キー industry の取り違えに注意。ページ表示時の外部取得は行わない。対象期不一致や原稿漏れはテストで検出し、古い説明を最新扱いしない。
3. [ ] `components/metric-chart/quarterly-chart.tsx` の figure 内、見出し・切替タブの直後に既存の `styles.ifrsNote` と同形式で `details` を1つ配置。初期状態は閉じ、summary は「事業内容・主な構成企業」。開くと事業内容、企業・部門、対象期、資料リンクを読めるようにする。タブの外に置き、単独と4期MAの切替で開閉状態を保持する。
4. [ ] `EarningsSummaryView` はグループ見出しがあると `includeMethodology` を false にするため、`series.note` への追記だけでは注釈を読めない。`segmentOverview` の有無で独立描画し、既存の「算出方法と補足」や再編警告は維持する。同ビュー末尾の `SourceList` にも表示対象の注釈出典を集約し、同一URLの重複を確認する。

**TDDと表示確認**

- [ ] 新規 `tests/unit/segment-overviews.test.ts` で最初に日立の1系列、次に全20系列の原稿・対象期・根拠資料を照合。企業名の空配列、別会社の同名キー、前期の原稿、無効な出典を検出する。コード上の件数確認に加え、原稿ごとに所属と事業内容を原資料と突き合わせる。
- [ ] `tests/components/quarterly-chart.test.tsx` で初期閉状態 → 開く → 事業説明・企業名・対象期・リンクを読む → MAへ切替 → 同じ注釈が開いたまま → 閉じる、を検証。企業情報が確認できない場合の文言、非セグメント系列で注釈が出ないことも確認。
- [ ] `tests/components/earnings-summary.test.tsx` でグループの算出方法を閉じたまま各グラフの注釈を個別に開けること、隣の事業の企業名が混ざらないこと、10%未満の事業の注釈が残らないことを確認。390px幅で長い法人名とリンクが自然に折り返され、グラフ操作を妨げないこと、Tab・Enter・Spaceで操作できることをブラウザで確認する。

## 4. frontend-design と画面の受け入れテスト

- [ ] `company-registry.ts` の `segmentQuarterlyContext` で全7社の見出しに「売上高10%以上」を一度だけ表示。楽天は「セグメント売上収益合計の10%以上」とし内部取引等を含む旨を付記。算出方法に各社の対象期と分母を記載し、既存の指標変更・事業移管の警告を保持。目次の短い「事業別利益」は維持する。
- [ ] 企業ページで単独とMAを切り替え、日立の調整後営業利益の最新値が348,900百万円と333,550百万円になることを確認。事業別利益の領域内でモビリティが残り、その他・全社及び消去のグラフが消え、別の構成比表には両者が残ることをテスト。NEC・富士通も除外対象の不在と構成比表の保持を確認。

- [ ] `tests/components/ma-comparison.test.tsx` と `annual-comparison.test.tsx` で各モードの「営業利益」→ 日立と他社を選択 → 実数・指数切替 → 参照期変更 → 日立解除 → 再選択をテスト。選択欄だけでなく凡例、参照値、比較表、表示中の出典を検証。他社だけのとき・別指標に移ったときに日立の注記が残らない。両パネルは訪問後 hidden で残るため表示中の領域にクエリを絞る。
- [ ] `app/compare/{panel,annual-panel,comparison-legend}.tsx` の既存レイアウトを使う。凡例と表に「日立製作所（調整後営業利益）」、グラフ近くに「日立製作所は会社公表の調整後営業利益を使用しています。他社の営業利益とは定義が異なります。」を表示。年次の一律「連結営業利益」説明も整合させる。会社名・slug・色・検索対象は変えず表示用ラベルで区別。スマホや出典を閉じた状態でも判別可能にする。
- [ ] `tests/components/new-company-page.test.tsx` 等で `/companies/hitachi#adjustedOperatingIncome-chart` の着地点と「事業別利益」目次 → `#segment-quarterly-heading` → 対象グラフ → 単独値・MAを確認。`components/earnings-summary/earnings-summary.tsx` の有効値フィルタ、`app/companies/[slug]/page.tsx` の目次条件、`segment-band-chart.tsx` の構成比全区分を保つ。グラフ以外の同名テキストで合格させない。
- [ ] 1440、768、390pxの実ブラウザで確認。既存の会社色、文字サイズ、表の数値揃えを維持。長い事業名、凡例の折返し、タップ・キーボードフォーカス、横スクロール範囲、欠測時の線の切れ目、コンソールエラーを点検。指標差を色やホバーだけに依存させない。

## 5. 仕様と完了ゲート

- [ ] 実装と同時に `openspec/specs/irinfo/spec.md` の Data Sources、Data Flow、Component Tree、Requirements を同期。調整後値を共通指標に入れない既存制約と比較画面の例外を両方記す。各要件に以下の WHEN / THEN を含める。
  - WHEN 営業利益比較に日立を含める THEN 4期MA・長期とも会社固有の名称、値、出典、定義差が読め、共通営業利益依存のROICは欠測を保つ。
  - WHEN 最新構成期の売上比率がちょうど10%になる THEN 当該事業を事業別利益に一度だけ掲載し、10%未満のグラフは表示せず、構成比では全区分を維持する。
  - WHEN 事業別利益の「事業内容・主な構成企業」を開く THEN 該当事業の説明、確認できた企業・部門または確認状況、対象期、公式出典が読め、単独と4期MAを切り替えても同じ注釈が維持される。
  - WHEN 事業移管・指標変更の境界をまたぐ THEN 単独実績を保ち、該当する4期MAのみ欠測にする。
- [ ] `pnpm run typecheck`、`pnpm test`、`pnpm run build`、`git diff --check` を実行。実装時の package.json・hooks も再確認。調査時点で lint・coverage・spec-refs・smoke-test 専用スクリプトはない。利用可能なら実行し、なければ未実行理由、上記境界・経路のテスト結果、仕様内参照の照合、`pnpm start` での /compare と7社ページのブラウザ確認を記録。手動確認をカバレッジ測定済みと扱わない。
- [ ] `git status --short` と差分を確認。完了報告には日立の採用資料・欠測期・基準年度、各社の表示件数と増減、注釈の整備件数・構成企業を特定できなかった事業、失敗・未実施の検証を含める。今回の依頼はこの計画の保存まで。実装、仕様変更、コミット、push は行わない。
