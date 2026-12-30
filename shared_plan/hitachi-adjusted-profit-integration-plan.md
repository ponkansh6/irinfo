# 日立製作所の調整後営業利益を企業ページと一覧に組み入れる

2026-12-30 作成。main を fast-forward で取り込んだ後の `b176390` が基準。今回は計画書のみ。以下のチェック欄は後続の実装者用。

## 1. 到達点と既存実装

利用者が一覧から日立を開き、同じ名称の利益を上期累計、四半期単独、4期移動平均、通期で追い、売上から親会社帰属利益に至る内訳を確認できるようにする。会社公表値の名称と期間を数値の近くに示す。

[前計画](./hitachi-operating-income-and-major-segments-plan.md)の比較と主要事業の作業は取り込み済み。前計画で対象外だった一覧と利益要因には、今回、日立専用の表示経路を追加する案とする。共通の営業利益に代入しない原則は維持する。IFRS第18号への移行は将来の判断手順だけを記載する。

|場所|取り込み後の事実|今回の変更案|
|---|---|---|
|トップ `/`|営業利益列は共通キーだけを引くので日立は「—」|日立のセル内に「調整後営業利益」と累計額・前年同期比を表示|
|企業 `/companies/hitachi`|サマリーの調整後利益は優先順外。四半期の別系列とリンク先は存在|売上収益→調整後営業利益→親会社帰属利益に統一。四半期も同順にする|
|利益要因|両図とも共通営業利益を参照し、日立の内訳も未登録|日立の2図を調整後営業利益で接続。内訳を短信から登録|
|年間指標|比較用の12期分が存在。企業ページの選択肢には未接続|同じ系列を選択可能にする|
|`/compare`|4期MA・長期とも組み入れ済み|再実装しない。ラベル、値、注記、リンクを回帰検証|
|事業別利益|会社公表の Adjusted EBITA。主要事業の選定済み|旧区分で算出できる4期MAを6点追加し、区分の切替を明示。10%判定・構成比は維持|

**対象外**　他社の指標変更、調整後値を使った共通営業費用差額・ROICの算出、年次の再転記、推定のIFRS営業利益、将来の自動切替、新規API。売上原価・販管費の独立開示系列は残す。比較に存在しない派生指標はゼロ埋めしない。

## 2. 準備とTDDの進め方

- [ ] 単独作業。開始時に `git status --short`、`git rev-parse --short HEAD` を記録。既存の AGENTS.md、画像、mobile-ma-review/ 等を変更しない。基準から進んでいれば対象ファイルとテストを再確認。
- [ ] AGENTS.md、`~/.codex/skills/tdd/SKILL.md`、`~/.codex/skills/frontend-design/SKILL.md`、後者の `references/anti-slop.md`、`openspec/config.yaml`、`openspec/specs/irinfo/spec.md` を読む。コードを書く前に `node_modules/next/dist/docs/app/getting-started/` の layouts-and-pages.md、server-and-client-components.md、css.md を読む。
- [ ] `pnpm run typecheck` と `pnpm test` の開始状態を保存。ブラウザで日立と対照のNECを開いて現状の差を記録。以下は A→F の順。各節内も期待動作を一件ずつテストにする。
- [ ] Red は例として `pnpm test tests/unit/new-company-summaries.test.ts -t "日立の上期"`。追加したテスト名とパスに合わせて実行し、期待値と実測値を記録。未検出、import エラー、環境不備は解消して再試行。初めから通る既存機能は回帰確認とする。Green は最小変更後に同じコマンドを実行。Refactor 後に対象ファイル全体と関連テストを再実行。型の変更ごとに typecheck。全テストを先に書き溜めない。

## 3. 数値の根拠とテクニカルキーポイント

[日立 2027年3月期 第2四半期決算短信〔IFRS〕](https://www.hitachi.com/content/dam/hitachi/global/ja_jp/press/files/2026/10/1028/2026_2Q.pdf) の表紙注1・2とPDF第4ページ「要約中間連結損益計算書」を2026-12-30に照合。右の当期列、2026年度Q2累計、百万円。転記時にも原表と既存の sourceUrl・retrievedAt を照合。以下はテストの独立した期待値。

|区間|内訳の符号付き金額|検算|
|---|---|---|
|売上収益から調整後営業利益|売上原価 −3,923,051、販売費及び一般管理費 −1,047,717|5,614,028 − 3,923,051 − 1,047,717 = 643,260|
|調整後営業利益から親会社帰属利益|その他の収益 +2,630、その他の費用 −21,437、金融収益 +22,940、金融費用 −22,536、持分法による投資損益 +2,633、受取利息 +16,132、支払利息 −13,688、法人所得税費用 −184,635、非支配持分への利益配分 −28,678|643,260 − 226,639 = 416,621|

- 金融収益・費用と利息が別掲。EBIT 627,490、税引前中間利益 629,934、中間利益 445,299 は途中の照合値。加算項目にしない。非支配持分は親会社帰属額へ移るときに控除する。
- 上期の前年同期は508,043、増減率は会社公表の+26.6%。Q2単独348,900、最新4期MA 333,550とは期間が異なる。補足資料の単独額は丸め済みで、Q1とQ2の和643,100を上期に転用しない。
- 調整後営業利益は売上収益から売上原価と販管費を引いた額。その他の収益・費用のすべてを一時損益と説明しない。Adjusted EBITAは企業結合で認識した無形資産等の償却費を足し戻した指標。上期699,651を連結の調整後営業利益に使わない。EBITDAとも別。

## 4. 実装順と合格条件

### A. 利益の基準と内訳を対応付ける

- [ ] `tests/unit/new-company-summaries.test.ts` の日立の内訳が undefined という現状期待を、日立専用の検算テストへ置き換える。共通営業利益が null のテストとNEC・富士通の検算は残す。原表の各項目、符号、順序、両区間の合計、単位、対象期、出典を検証。合計だけでは利息の相殺や誤分類を検出できない。
- [ ] `lib/data/schema.ts` の profitBreakdownSchema に任意の `basisKey`（operatingIncome または adjustedOperatingIncome）を追加。既存の未指定は利用側で operatingIncome と解釈。Zod の parse 後にもキーが残ること、未知キーの拒否を確認。既存の型定義・利用者は `rg 'profitBreakdown|ProfitBreakdown' lib components tests` で確認。
- [ ] `lib/data/companies/new-company-summaries.ts` の日立分岐で既存の metrics を保持し、profitBreakdown に basisKey、unit、sourceUrl、retrievedAt、operating 2項目、attributable 9項目を設定。見た目の都合で原データを合算しない。これまで通り営業利益は null。既存の調整後営業利益を二重登録しない。

### B. 一覧、サマリー、四半期の並びを揃える

- [ ] `tests/components/home.test.tsx` で日立のリンク内に限定し、正式名、643,260、+26.6%相当の既存書式とリンク先を確認。NECの営業利益も確認。表示専用の選択条件は「共通値が有限なら優先、共通値が欠測で日立かつ調整後値が有限なら調整後、それ以外は既存の欠測」。0と負数も有効。別会社に調整後値を与えた合成ケースで誤採用を防ぐ。
- [ ] `app/page.tsx` の営業利益セルだけで選択。金額・割合・名称は同じ metric から出す。PCで dt が視覚的に隠れる場合も日立の金額の直上に正式名が読めるよう `app/page.module.css` を調整。モバイルで二重表示しない。aria-describedby の参照と行リンクを維持。
- [ ] `tests/components/new-company-page.test.tsx` でサマリーの表示順と `#adjustedOperatingIncome-chart` のリンク先がページ内に1個あることを検証。`components/earnings-summary/earnings-snapshot.tsx` の preferredKeys で調整後を営業利益の直後に配置。両方存在する場合も帰属利益が slice(0, 3) から落ちないよう利益枠は1つに絞る。他社の独自指標を巻き込まない。
- [ ] `components/earnings-summary/earnings-summary.tsx` は現状、通常系列の末尾に別ループで描画する。調整後の単独・MAの組を帰属利益の直前に一度だけ描画。元配列に splice せず、既存の nonGaap、出典、キーを維持。単独→MA→単独で末尾348,900→333,550→348,900と10期の表示を確認。比較用11期系列を企業ページに流さない。

### C. 利益要因の2図を復元する

- [ ] `tests/components/earnings-summary.test.tsx` に実データを通し、各 figure の見出し・始終点・符号付き内訳・表・空表示の有無を検証。2図の接点がともに643,260であること。共通利益と調整後利益が異なる合成例で basisKey の選択も検証。
- [ ] `components/earnings-summary/profit-waterfall-chart.tsx` の ProfitWaterfallFigure で basisKey から中間指標を1回解決。前半の終点、後半の始点、title、WaterfallStep.group の型と値、SVGの読み上げ、表の caption・行名まで同じ名称を使う。既存の両 figure の id を変えない。日立の通常利益を偽装する summary のコピーは禁止。
- [ ] 指定した中間値欠測・単位不一致なら別指標へ黙って切り替えない。既存の空表示を保ち、日立の基準値不足なら指標名を示す。内訳合計と区間差の差が1百万円なら既存の丸め注記、2以上なら差額表示を合成データで確認。実データでは差額代替も丸め注記も出ない。
- [ ] 後半は合計棒込み11本。現状の固定描画幅と棒幅では長い名称が重なる。まず全件の表を残し、図では「その他の損益 −18,807」「金融収支（利息込み）+2,848」「持分法損益 +2,633」「法人所得税費用 −184,635」「非支配持分 −28,678」の5要因にまとめる案。グループは日立の原項目に明示的に割り当て、配列添字で決めない。図と表の合計一致、集約内容の説明、全9件が読めることをテスト。必要なら表示用のグループ属性をスキーマに追加。既存の他社の図は維持。

### D. 比較用の通期値を企業ページでも利用する

- [ ] `tests/components/annual-metrics.test.tsx` と企業ページテストで「年間指標」に限定し、売上→調整後営業利益→別指標→調整後営業利益を選ぶ。見出し、グラフ名、数値表、出典が連動すること。2014年度641,325、2025年度1,199,275、全12期。全点nullなら選択肢を出さず、0は残す。
- [ ] `app/companies/[slug]/page.tsx` から `entry.earnings.adjustedOperatingAnnual` を `lib/data/annual-selector.ts` の availableAnnualMetrics に任意の第3引数として渡す。企業表示用 AnnualMetric の key だけに adjustedOperatingIncome を追加し、売上の次に挿入。共通 annualMetricKeys、AnnualFinancialKey、annualFinancials.operatingIncome は維持。比較画面に新しい選択肢を増やさない。
- [ ] `components/earnings-summary/annual-metrics.tsx` で追加キーを絞り込んでから共通ラベル辞書を参照。選択肢と見出しの双方に正式名を出す。既存の fiscalStartYear で期末年を一度だけ変換。periodId は変更しない。`lib/data/companies/hitachi-adjusted-annual.ts` の「比較専用」コメントを実態に合わせ、値、6資料、取得日、注記は再利用。

### E. 定義と欠損理由を画面で伝える

- [ ] `lib/data/companies/company-registry.ts` の日立向け methodology、warning と `hitachi-adjusted-operating.ts` の note を見直す。例「日立は売上収益から売上原価と販管費を引いた額を調整後営業利益として公表しています。その他の収益・費用は、この後に反映されます。」事業別利益には「Adjusted EBITAは、調整後営業利益に企業買収で生じた無形資産等の償却費を足し戻した指標です。」を添える。
- [ ] 会社が別指標を公表する場合、定義変更で比較できない場合、サイト未収録を区別。null だけから「未開示」と推測しない。用語の説明は数値に近い既存の注記欄へ。内部キーや「共通営業利益」という実装上の呼称は画面に出さない。

### E-2. 日立の事業別4期MAを、同じ事業範囲の実績4点から補う

**調査結果**　2025年度Q1〜Q3のデジタルシステム＆サービス（digital）とコネクティブインダストリーズ（connective）の計6点は、事業移管前の範囲で算出できる。2026年度期首の事業移管に伴い、現行の単独系列は2025年度から移管後の範囲に組替済み。2024年度と2025年度の単独表示値をそのまま平均すると異なる範囲が混ざる。今回追加するのは旧区分で計算した参考MA。現行区分に遡及換算した数値とは区別する。

**一次資料**　[日立 2025年度決算補足資料 Excel](https://www.hitachi.com/content/dam/hitachi/global/ja_jp/press/files/2026/04/0427/2025_Ansup.xlsx) を2026-12-30に取得・照合。シート名は P4 と「P6,7」（カンマを含む1シート）。Adjusted EBITA (Total) 行、単位は十億円。B〜EはFY2024 Revised、G〜JはFY2025。F・Kの通期列は除く。[2025年度決算短信のセグメント情報](https://www.hitachi.com/content/dam/hitachi/global/ja_jp/press/files/2026/04/0427/2025_An.pdf#page=11)に従い、FY2024も持分法損益を加算しない改定後の算式で揃える。移管後のFY2025以降は既存の[2026年度Q2補足資料](https://www.hitachi.com/content/dam/hitachi/global/ja_jp/press/files/2026/10/1028/2026_2Qsup.xlsx)を維持する。

|キー・原表セル|FY2024 Q1〜Q4（十億円）|移管前FY2025 Q1〜Q3（十億円）|追加するFY2025 Q1 / Q2 / Q3 のMA（百万円）|既存FY2025 Q4のMA（移管後、百万円）|
|---|---|---|---|---|
|digital、P4 B19:E19・G19:I19|78.7 / 90.4 / 95.7 / 129.2|66.4 / 109.9 / 108.7|95,425 / 100,300 / 103,550|119,225|
|connective、P6,7 B40:E40・G40:I40|71.4 / 84.0 / 100.0 / 89.8|68.3 / 99.9 / 101.8|85,525 / 89,500 / 89,950|85,025|

例　digital FY2025 Q2 は (95,700 + 129,200 + 66,400 + 109,900) ÷ 4 = 100,300。単独表示の71,400・118,100を含めない。上表のMAは照合用。実装には単独値を百万円で登録し、MAは必ず計算する。

1. [ ] Red　`pnpm test tests/unit/new-company-segment-quarterly.test.ts -t "日立"`。既存テストのFY2025 Q1・Q3の null 期待を変更し、2事業×3期を periodId ごとに検証。FY2024 Q4は98,500 / 86,300、FY2025 Q4は上表の値、単独FY2025 Q1は71,400 / 63,200のまま。各系列10点のうちMA有効7点、先頭3点だけnull。対象外の energy、mobility、非表示の corporate、NEC、富士通の境界動作も回帰確認。
2. [ ] Green　`lib/data/companies/new-company-segment-quarterly.ts` の hitachiRows と boundaryAfter を保持。移管前のFY2025 Q1〜Q3の6原値だけを別の periodId → 事業キー → 金額の表に保持する。FY2024は既存行を共有。hitachiSources の2025年度資料ラベルを両年度・シート名まで含む表記に修正。重複URLは増やさない。
3. [ ] build の通常窓は既存計算を維持。境界をまたぐ場合にだけ、任意の旧区分データが指定されたキーで代替窓を作る。境界以前は既存行、以後は旧区分表の**全該当期**を使う。連続する4期が揃い全値が有限なら合計÷4、欠落時はnull。新旧の値を期別にフォールバックしない。0・負値は有効。旧区分1点欠落、0、別キーのみの合成ケースも検証。境界を一律削除しない。Q4からは移管後だけで4期が揃うので旧区分を使わない。
4. [ ] `lib/data/quarterly.ts` の QuarterlyMovingAveragePoint に必要なら任意の範囲ラベルを持たせ、対象2事業の有効MAに「移管前」「移管後」を付ける。FY2024 Q4〜FY2025 Q3は移管前、FY2025 Q4以降は移管後。実際の事業移管日と、MA表示の切替期を混同しない。
5. [ ] `components/metric-chart/quarterly-chart.tsx` の4期MA表示ではFY2025 Q3とQ4の間に区切りを示す。図の近くに「2025年度Q3までは移管前、Q4からは移管後の事業範囲で計算しています。2025年度Q1〜Q3は単独表示と集計範囲が異なります。」と明記。数値表とSVGの説明にも範囲を付ける。色だけに頼らない。単独表示へ戻したらMAの区切りと専用説明を消す。registry の warning と元系列の note に残る「表示しません」を更新し、対象外の事業に誤った注記を出さない。
6. [ ] `tests/components/quarterly-chart.test.tsx` と `tests/components/new-company-page.test.tsx` で単独→MA→単独の金額、範囲、出典、区切りを確認。390pxでも区切りが棒・ラベルと重ならないこと。表を開いて6点の金額を再確認。旧区分を示さず連続比較できるように見せる実装は不可。
7. [ ] 先頭のFY2024 Q1〜Q3は別問題。FY2023 Q2〜Q4について同一事業範囲・同一算式の公式四半期値を確認できた事業だけ計算履歴に追加し、表示は10期を維持。旧算式の値、通期按分、直線補間、3期以下の平均は使わない。今回の照合では当該履歴は未確認。取得できない窓は欠測のまま「同じ基準の過去4四半期が揃っていません」と示す。

### F. 比較と他社の回帰確認

- [ ] `tests/unit/ma-comparison.test.ts`、`tests/unit/hitachi-adjusted-annual.test.ts`、`tests/components/{ma-comparison,annual-comparison}.test.tsx` を実行。日立は営業利益比較で各1行、正式名と定義差あり。4期MAの暦年2024年1〜3月は188,925、先頭指数100、末尾333,550。長期の共通基準は2015年度で指数100。実数・指数切替と企業リンク先を確認。
- [ ] `lib/data/ma-comparison.ts` の income と `lib/data/annual-comparison.ts` の ratioSource には調整後値を入れない。日立のROIC・差額営業費用に有効値なし。ほか6社の順序、通常利益、楽天のNon-GAAP、KDDIの調整値、NEC・富士通の内訳が変わらないこと。

## 5. IFRS第18号の移行メモ（今回の実装対象外）

[IFRS財団の公式概要 p.6、経営者定義業績指標・適用日](https://www.ifrs.org/content/dam/ifrs/project/primary-financial-statements/ifrs-standard/projectsummary-ifrs18-april2024.pdf) によると、2027年1月1日以降に開始する事業年度から適用、早期適用可。3月決算の日立なら通常は2028年3月期。日立の実際の適用と指標の継続は会社開示で確認する。

1. 決算短信・有報の適用基準、営業利益、組替済み比較情報と注記を確認する。営業区分には臨時・変動の大きい損益も含まれ得る。既存数値に「その他」を足し引きしてIFRS営業利益を生成しない。
2. 公式値が揃った時点で別変更として共通営業利益を登録。会社が調整後値を併記する場合は履歴を別に維持。経営者定義業績指標に該当するかは開示に基づいて判断。適用年や現在日時だけで切り替えない。
3. 特に annual-comparison.ts の findAnnual は現状調整後系列を先に選ぶ。将来は値・名称・出典を一組で選び、旧定義との混在を避ける。組替済み期間を優先し、比較不能な境界をまたぐMA・指数は作らない。共通値のみ、調整後のみ、両方あり、組替なしをテストしてから切替。

## 6. 仕様同期、frontend-design、完了確認

- [ ] 各変更と並行して `openspec/specs/irinfo/spec.md` の概要、Data Sources、Data Flow、Component Tree、Requirements を同期。「比較だけ」「比較専用」「内訳なし」等の古い制約を検索して新しい利用先と整合させる。各要件に最低1組の WHEN / THEN を書く。例を以下に示す。
  - WHEN 一覧から日立を開く THEN 上期の調整後営業利益643,260百万円と前年同期比+26.6%が同じ名称で読める。
  - WHEN 利益要因を見る THEN 2図が調整後営業利益で接続し親会社帰属利益416,621百万円まで照合できる。
  - WHEN 年間指標で調整後営業利益を選ぶ THEN 12期の実額・定義・出典が切り替わる。
  - WHEN 日立の対象2事業で4期MAを選ぶ THEN 2025年度Q1〜Q3の旧区分による6点とQ4からの区分変更を示し、同一範囲で4期揃わない窓は欠測にする。
  - WHEN 日立を他社と比較する THEN 営業利益の行に正式名が付き、ROICや営業費用差額に調整後値が混入しない。
- [ ] frontend-design の方針は既存の財務表の列位置、企業色、桁区切り、余白を維持し、名称と対象期間を先に読めるようにする。説明用のカード追加は不要。1440・768・390pxで一覧→日立→利益要因→年間指標→比較を実ブラウザで操作。長いラベル、負号、棒・軸・注記、開閉後の表、横はみ出し、フォーカス、キーボード、色に依存しない識別、コンソールを確認。NECでも同じ経路を確認。スクリーンショットは作業ツリー外に保存。
- [ ] `pnpm run typecheck`、`pnpm test`、`pnpm run build`。成功後 `pnpm start` で上記3経路をスモークテスト。lint、coverage、spec-refs、smoke-test は基準時点の package.json に専用スクリプトなし。実装時に設定を再確認し、利用可能なゲートを実行。未設定なら未実行と明記し、対象テストの網羅範囲、仕様の参照パス・アンカーの実在、手動確認結果を別途記録する。
- [ ] `git diff --check`、`git diff --stat`、`git status --short` と差分本文を確認。各節のRed/Green、数値照合、画面別結果、残る欠測の理由を報告。今回の計画作成に実装・コミット・pushは含めない。
