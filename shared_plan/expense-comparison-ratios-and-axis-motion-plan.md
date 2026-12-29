# 費用の上向き表示、比較指標の整理と3指標追加、長期グラフの縦軸遷移

2026-12-29、調査時 HEAD `0e28cd7`。計画のみ。以下のチェック欄は実装担当者用。対象は4社（NTT、楽天、KDDI、ソフトバンク）の個社ページと `/compare`。古い計画の完了記録は書き換えない。

## 1. 受入条件と範囲

- [ ] 個社の営業費用内訳・金融費用・法人税等・FCF内の設備投資額は四半期・4期MAとも通常の費用がゼロ線より上。年間指標の人件費も正。グラフ、読み上げ、詳細表、注記で同じ意味になる。
- [ ] 4期MA比較から「売上原価」「販売費及び一般管理費」「法人税等」の3指標だけを取り除く。個社の科目と会社単位の「実数比較のみ」は残す。
- [ ] 4期MAは売上高・営業収益、長期は人件費で開き、どちらも「実数比較 → 指数比較」の順で初期は実数。長期は増減率比較（基準年度＝0%）を指数比較（基準年度＝100）へ変更。期間を往復したときはそれぞれの選択を保つ。
- [ ] 比較の両期間に ROIC、純利益率、ネットデット/EBITDA をこの順で末尾追加。既存7＋3で4期MAは10種類、既存6＋3で長期は9種類を目標とする。個社の年間指標は従来の6種類。
- [ ] 個社の「年間指標」の選択変更と比較の「長期比較」の指標・表示方法変更で、前の縦軸から新しい縦軸へ滑らかに遷移。期間ラジオそのものの切替や初回表示に架空の開始軸を作らない。

## 2. 作業開始とTDDの進め方

1. 単独で作業。git status --short、git rev-parse --short HEAD で起点を記録。AGENTS.md、既存画像、mobile-ma-review/ 等の無関係な差分に触れない。hooks は有効のまま。今回の計画保存にコミット・push は含めない。
2. `~/.codex/skills/tdd/SKILL.md`、`~/.codex/skills/frontend-design/SKILL.md` と後者の references/anti-slop.md を読む。実装前に node_modules/next/dist/docs/app/getting-started/ の layouts-and-pages.md、server-and-client-components.md、css.md を読む。openspec/config.yaml と openspec/specs/irinfo/spec.md を確認。
3. pnpm run typecheck、pnpm test で既存失敗を分ける。最初に第5節の資料の揃い具合を調べる。その後 A → B → C → D → E の順で、各項目と対応する仕様書を同時に更新する。
4. 各テスト例を一件ずつ Red → Green → Refactor。例として `pnpm exec vitest run tests/components/annual-metrics.test.tsx -t '人件費'`。テスト名は実際に追加した名前に合わせる。期待値と実際の表示が違うことを読み、最小変更、同コマンド再実行、関連ファイル全体の再実行の順。型エラーやテスト0件はRedに数えない。既存の逆向きの期待値は置き換え、欠測や選択保持の検証を消さない。

## 3. A　費用表示のテクニカルキーポイント

- **入口**　components/earnings-summary/earnings-summary.tsx の expenseCharts で item.points と同じキーの movingAveragePoints をともに変換する。年間は components/earnings-summary/annual-metrics.tsx の points 生成で key が personnel のときだけ同じ変換。lib/data/companies/personnel.ts は年額を負で保持している。lib/data/annual-comparison.ts の amountFor と比較側の人件費表示は既に正。そこへ再反転を足さない。
- **符号**　符号付き寄与として保存された費用の表示関数を一つ作る。null → null、0 → 0、通常の −120 → 120、戻入 +15 → −15。負のゼロを出さない。元配列を変更せず map で点の value だけを差し替える。全グラフ共通の絶対値化は禁止。軸計算の前に変換し、SVGの座標、title/desc、表、注記まで同じ配列から作る。既に正の営業費用合計はそのまま。「プラス」は正の数値と上向きを意味し、既存の金額書式を使う。
- **対象の棚卸し**　lib/data/companies/ の ntt-cost-quarterly.ts、rakuten-expense-quarterly.ts（金融事業の支払利息を含む）、kddi-expense-quarterly.ts、softbank-expense-quarterly.ts と company-registry.ts を確認。各社の note、methodology、説明内の「負値」も修正。利益の増減要因図、赤字、元の損益計算、FCF算式は維持。
- **金融費用・法人税等**　earningsAdjustmentCharts でも四半期と4期MAを同時に変換する。lib/data/companies/earnings-adjustment-quarterly.ts の earnings-adjustment-income-tax は税費用を正、税還付・税効果によるプラス寄与を負で表示。各社の *-adjusted-interest-estimate は負で格納された支払利息の推計額を正向きに直し、推計の注記は維持。将来の収益項目まで反転しないようキーで限定する。
- **金融純額の扱い（実装案）**　現行の earnings-adjustment-finance-net は金融収益−金融費用の純額しか持たない。表示時に反転し「純金融費用（金融費用−金融収益）」と明示。費用超過なら上、収益超過なら下。総額の金融費用と誤認させない。個社の見出し、目次、説明、表、読み上げも確認する。利益の増減要因図では利益を増減させる方向を保ち、表示用の値を計算に戻さない。
- **FCF内の設備投資**　components/metric-chart/fcf-chart.tsx は既に支出額を正で受け取る。上の反転関数を使わず、四半期・4期MAの軸入力、MA線の期間別Map、四半期棒の capExY、MA点の capex から描画用のマイナスを外す。棒の上下・伸長方向は新座標とzeroYで決定。表は元の値を維持。descとキャプションの「符号を反転」「負向き」を修正し、FCF＝営業CF−設備投資額を明示。元が負の設備投資は負のまま。営業CF・FCF・会社調整後FCFの値は変えない。
- **追加Red例**　tests/components/earnings-summary.test.tsx で金融純額−20→純金融費用20、純額+8→−8、税寄与−30→30、税戻入+5→−5、調整後支払利息−7→7を確認。tests/components/fcf-chart.test.tsx の旧反転テストと説明文を更新。営業CF100、設備投資40なら両棒とも上、FCFは60。設備投資−10なら下、FCFは110。4期同値でもMAの線・点・表が一致し、欠測点は描かれない。大きな設備投資で軸上限の取りこぼしも検出する。
- **Red例**　tests/components/earnings-summary.test.tsx と quarterly-chart.test.tsx で NTT 2024年度Q1 人件費 779,863 百万円の棒上端が0線より上。4期MAへ切替後は (727175＋742219＋760957＋779863)÷4 が正の線と表に出る。欠測は線が途切れる。annual-metrics.test.tsx で NTT 2025年度 3,214,887 百万円、赤字の利益へ往復して符号が崩れない。4社のページテストで費用注記と元データの非破壊を確認。

## 4. B　比較の削除と操作順

1. tests/unit/ma-comparison.test.ts の税・原価・販管費の基準値テストを、実データと税が正の架空5社目でも3キーが存在せず売上5社が残る検証へ。lib/data/ma-comparison.ts の metrics と専用 for ループから costOfSales、sga、incomeTax を外す。company-registry.ts の comparisonInputs は参照検索し、他用途がなければ専用プロパティ・代入・不要importを整理。comparisonHistory は売上等にも必要。個社の税額・費用・履歴は残す。
2. app/compare/panel.tsx の metricOrder と metricShortLabels からも除く。未登録キーを末尾に追加する concat があるため、順序だけの修正では再出現する。actualOnly フラグによる一括除去はしない。営業利益・親会社帰属利益の赤字企業を実数で確認できることが必要。
3. panel.tsx の mode 初期値を value にする。annual-panel.tsx は既に value。両方のタブ配列を value → index に統一。Home は先頭、End は末尾、左右は循環。tabIndex、aria-selected、フォーカスを実際の配列から決める。長期の canIndex が偽なら実数1個と理由を維持。comparison-view.tsx の visitedAnnual と hidden による状態保持を維持する。
4. tests/components/{ma-comparison,annual-comparison}.test.tsx で初期選択、DOM順、Home/End、左右、指標切替、期間往復を確認。営業利益の実数4社 → 指数3社 → 実数4社、楽天を手動解除後は往復しても3社。楽天の基準期 −42,483.75 は実数で負のまま。旧テストで指数を前提にするものは明示的にタブを選ぶ。PC・モバイル両方で3候補が消え、営業費用とEBITDA算出用の減価償却費等が残ることを名前で検証。

## 5. C　新指標のデータと計算

### 確定した集計方法と算式案

ユーザー確認済み。3指標の4期MAは直近4四半期のフロー合計と必要な期首・期末残高から算出する。四半期ごとの比率の単純平均は使わない。長期と比較できるよう両期間で定義を揃え、画面に算式を明示する。以下はこのサイト向けの算出案で、各社が公表した指標値とは区別する。今回の計画では外部資料の収集・数値照合は未実施。

| キー・単位 | 4期MA比較の各点 | 長期比較の各点 |
|---|---|---|
| roic・% | 直近4期営業利益合計 × (1−仮定税率) ÷ 期首期末平均投下資本 ×100 | 通期営業利益と前年度末・当年度末の平均投下資本で同式 |
| netProfitMargin・% | 直近4期の親会社帰属利益合計 ÷ 同期間の売上高・営業収益合計 ×100 | 連結通期の親会社帰属利益 ÷ 同期売上高・営業収益 ×100 |
| netDebtToEbitda・倍 | 当四半期末の（有利子負債−現金及び現金同等物）÷ 直近4期EBITDA合計 | 年度末の同じ純負債 ÷ 通期EBITDA |

- ROIC の仮定税率は比較用に一律30%を提案。会社の実効税率として記載しない。「ROIC（概算）」として税率、営業利益ベース、投下資本＝有利子負債＋自己資本を説明。現金をここでも引くと別定義になる。期首は t−4 四半期末。直前四半期末とは異なる。利益は通常の連結値。税額の表示符号変更や削除指標に依存させない。
- 4期MAの金額系列から合計を得るときは未丸めの平均×4。純利益率は分子分母とも同じ窓なら平均同士で可。EBITDAは lib/data/companies/ebitda-comparison.ts の ebitda.points が既に平均。これをそのまま分母にすると倍率が4倍になる。残高を合計しない。比率の再移動平均も行わない。
- 期間不足・抜け・非有限値・必要な残高欠落・分母0以下は null。負の利益、ネットキャッシュ、分子ゼロは実数に残す。入力を百万円に揃え、計算中は丸めず、表示のみ小数最大2桁。%は既に100倍した数値に記号を付ける。比較指数は単位なし。%ポイント差と指数の変化率を混同しない。

### 入力調査と実装順

1. 4社×3指標ごとに、開始期・最終期・基準期の有無・不足する原数値・連結範囲・単位・一次資料とページ・取得日を記録。会社IRの決算短信、補足資料、有価証券報告書の訂正後値を優先。長期は既存の年度範囲を目標に初年度前年末も調べる。4期MAの2024年1〜3月には2023年4月〜2024年3月のフローと2023年3月末・2024年3月末の残高が必要。楽天は12月決算なので年度をまたぐ。
2. 売上、営業利益、親会社帰属利益は ma-comparison.ts の history?.metrics と annual-financials.ts を照合。負債・自己資本は各社の *-capital.ts と capital-chart.ts を確認。company-registry.ts の注記に注意。NTTは銀行連結前後、楽天は社債・借入金の範囲、KDDIは金融除外、ソフトバンクはLINEヤフー等の除外がある。ntt-cash.ts は銀行分を控除した概算、rakuten-cash.ts は金融各社控除。comparisonHistory.cash はFCF系列で現金残高には使えない。
3. 連結範囲の揃う原数値を優先し、既存系列で範囲が合わないときは比較専用に公式資料から補う。KDDI・ソフトバンクの現金、各社の過年度残高・年次EBITDAを特に点検。連結EBITDAに一部事業だけの純負債を黙って対応させない。会社ごとの調整後EBITDAの定義差を出典と一緒に表示。根拠が取れない点は空白とし、全社欠測なら未達として不足資料を報告。ダミー値や空の選択肢で完了にしない。
4. 新規候補 lib/data/comparison-ratios.ts に純粋な算出関数を置き、資料と入力列は lib/data/companies/ 配下の既存形式で静的管理。ソースURL・資料名・対象期間・取得日を各入力に紐付け、結果には使用した全資料を重複なく渡す。期間IDで結合し、重複はエラー、欠測を詰めない。実行時の外部通信、新しい依存、クライアントへの財務データ一括importは不要。
5. 4期MAは ma-comparison.ts の row と ma-index.ts の calendar / indexPoints に渡す。基準期欠測は現行 panel.tsx の points[0] 判定で実数からも消えるため資料調査で先に検知。長期は annual-comparison.ts の findAnnual を拡張し、比較専用の年次系列から fiscalStartYear を一度だけ適用。3月決算2026年3月と楽天2025年12月は同じ2025年度。年次は最初に各対象社の実数が揃う共通年度を新指標の基準とし、共通年度なしなら実数と理由を表示。
6. 新指標は基準が正の企業だけ指数化する案。ROIC・純利益率は既存利益と同様に期間内赤字なら実数のみ。倍率はネットキャッシュへの変化を赤字と呼ばず、正の基準後の負値を保持する。負またはゼロ基準の会社は実数に残す。既存の指標別ルールを変えず理由文を指標別に作る。
7. **Red例**　tests/unit/comparison-ratios.test.ts を新設。営業利益4期平均25、期首資本400・期末600なら70÷500＝14%。売上[100,100,100,700]、利益[10,10,10,0]なら3%（率の単純平均7.5%を検出）。負債800、現金200、EBITDA平均50なら3倍。現金900なら−0.5倍。欠落四半期、ゼロ分母、空白年、基準0、負の基準も個別に検証。実データは各社各指標の最低1点を資料から独立に手計算し、同じ範囲・定義の年度末と4期値の整合を確認。

## 6. D　型・表示・指数の接続

- lib/data/annual-metrics.ts の annualMetricKeys は個社の annual-selector.ts も走査する。ここに無条件で3キーを足すと financials[key] が壊れる。比較専用の軽量な定義ファイルを設け、RatioKey、AnnualComparisonKey = AnnualMetricKey | RatioKey、比較用キー配列、正式名、短縮名、単位を定義。annual-comparison.ts、app/compare/{page,comparison-view,annual-panel,chart}.tsx の型と生成対象を一緒に更新。型アサーションで不明キーを人件費に落とさない。
- panel.tsx の順序と略称も更新。app/compare/page.tsx の「比較できる指標」、両パネルのスケール文、凡例、参照期・全期間表、モバイルの data-label、出典、計算説明、chart.tsx の title・aria-label・desc・目盛を点検。「百万円」固定を単位定義に置換。長い名前は狭幅で「純負債/EBITDA」等に短縮しても読み上げ名は保持。既存の選択・詳細折りたたみ・企業色を使う。
- 長期は annualComparison がすでに index＝実数比×100 を返す。annual-panel.tsx の change と chart.tsx の AnnualChart にある index−100 を指数値表示から外し、percent、guides、基準線を4期MAの指数と合わせる。増減率の説明・対象外理由・表見出し・ヘルプも同時更新。基準比を別に表示する欄だけは index−100 のまま。実数の%と指数の基準線を独立に扱う。
- **Red例**　実数8%→10%で指数100→125、基準比を出すなら＋25%。「125%」「25」「10百万円」が指数欄に出ない。3倍→1.5倍は指数50。両期間の3指標で参照期を変えて同じ期の表と図・出典を照合。片方だけ欠測、全社解除、基準なしを確認。annual-selector.test.ts と annual-metrics.test.tsx で個社6種を保つ。

## 7. E　長期の縦軸アニメーション

1. **動きの基準**　components/metric-chart/use-axis-transition.ts の useAxisTransition を再利用。現状は150ms保持後300msで減速しながら補間。切替直後から見出し・表・出典は新指標の確定値。補間するのは軸の上下限で、会計値は補間しない。目盛、グリッド、ゼロ線、棒・点・折れ線を同じフレームの y 関数で計算する。
2. **個社**　annual-metrics.tsx の PeriodBars に付いた key={key} は旧軸を破棄する。外して指標キーを props で渡す。詳細を閉じ直す動作は details のみキーを付けて保つ。period-bars.tsx は空配列で早期returnするのでデータありの描画部分を子に分け、そこで毎回同じ順にフックを呼ぶ。getQuarterlyAxisScale([]) は例外。年間以外の PeriodBars 利用箇所は従来どおり即時表示。useChartVisibility と chart-motion.module.css の初回の棒伸長を軸遷移に重ねない。
3. **比較**　app/compare/chart.tsx の Plot は4期MAと共用。既存の min/max/intervals とガイド近傍の目盛除外を純粋関数に分ける。長期だけ目標上下限を AxisScale に変換して遷移させ、描画時の目盛は補間中の上下限から元の間隔規則で再生成。指数100付近だけの軸を強制的にゼロ始まりにしない。既存フックは同じキーでも上下限変化で動くため、対象外の4期MAには遷移を適用しない。参照年度の移動で再始動させない。
4. **破綻防止**　大きな金額と小さな倍率を往復すると途中で点が描画枠を越える。データ描画層だけ SVG clipPath で切り、IDは useId で一意にする。枠外のガイドは出さない。左余白を遷移中の桁変化で毎フレーム動かさない。連打時は現在の補間位置から再開し、古いフレームを解除。初回、同一範囲、prefers-reduced-motion: reduce では余分な待ちを作らない。フォーカスと横スクロールを維持。
5. **Red例**　annual-metrics.test.tsx と annual-comparison.test.tsx で matchMedia、performance.now、requestAnimationFrame、cancelAnimationFrame を制御し、act 内で時刻を進める。スケール差の大きい2指標で切替直後は旧軸、約300msで中間、450ms以降に新軸。途中で別指標を選んで最終値と出典が最後の選択に一致。負値を含む軸、同一範囲、動き軽減、アンマウントも確認。フック呼出回数だけで合格にしない。テスト後にスタブを戻す。

## 8. 仕様同期・検証・完了報告

- [ ] openspec/specs/irinfo/spec.md の Data Sources、Data Flow、Component Tree、Requirements を同期。検索語は「負値」「人件費」「売上原価」「法人税等」「増減率比較」「指数比較」「縦軸」「年間指標」。「金融収益・費用」「法人税等」「設備投資」「符号を反転」も検索。利益への寄与と税額の元データは保持し、個社の費用表示とFCFの旧反転仕様を更新。各要件に WHEN/THEN を付ける。例として WHEN 純利益率が8%から10%になる THEN 実数では10%、指数では125を示す。WHEN 年間指標を切り替える THEN 軸は旧範囲から新範囲へ遷移し、動き軽減時は即時反映する。
- [ ] pnpm exec vitest run tests/components/earnings-summary.test.tsx tests/components/fcf-chart.test.tsx tests/unit/ma-comparison.test.ts tests/unit/annual-comparison.test.ts tests/unit/comparison-ratios.test.ts tests/components/ma-comparison.test.tsx tests/components/annual-comparison.test.tsx tests/components/annual-metrics.test.tsx を実行。続けて pnpm run typecheck、pnpm test、pnpm run build、git diff --check。package.json に lint、coverage、spec-refs、smoke-test 専用スクリプトは調査時点でない。着手時に再確認し、利用可能なゲートを実行。未構成ならその旨と代替確認を記録し、未実行を合格扱いしない。
- [ ] frontend-design の実機確認は pnpm run start で起動後、ブラウザで /compare とトップから各社へ。1440・768・390pxで操作。4社の営業費用・金融費用・法人税等・FCF設備投資の四半期と4期MA、年間人件費、各比較の初期状態と全新指標、長いラベル、キーボード操作、空状態、出典リンク、折りたたみ、縦軸の途中と完了、動き軽減を確認。文字の重なり、ページ全体の横溢れ、色だけに頼る識別、コンソールエラーがないこと。静止画だけで動きの合否を決めない。
- [ ] git diff --stat、git diff、git status --short で範囲を照合。完了時は各社の収録期間・出典・未取得点、算式と仮定、テスト結果、未検証部分を報告。比較ページに各新指標が実データで現れ、実数と指数で適切な企業・値が見えるところまでを確認する。
