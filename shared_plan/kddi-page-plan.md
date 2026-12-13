# KDDI株式会社ページ追加 実装計画

## 1. ゴールと完成条件

- `/companies/kddi` を追加し、既存のNTT・楽天と同じ企業ページ構成で決算概要、四半期業績、FCF、セグメント、利益要因、出典を表示する。
- KDDIの会計年度は3月期で、連結財務諸表はIFRSに基づく。期間ラベルは公式表記に合わせ「2027年3月期」「2026年度」などを区別し、12月期企業の表記を流用しない。
- 数値は公式資料と照合した範囲だけ採用する。2026年3月31日付で過年度決算・有価証券報告書の訂正が公表されているため、訂正版がある期間は訂正版を優先し、原版との混在を避ける。各データ系列に出典URLと取得日を記録する。
- 変更時は `openspec/specs/irinfo/spec.md` の Data Sources、Data Flow、Component Tree、Requirements を実装と同期する。
- 完了時にテスト、型チェック、ビルドを通し、既存企業ページの表示と型契約に影響がないことを確認する。

## 2. 参照する実装・設計

- `lib/data/companies/ntt.ts`、`ntt-quarterly.ts`、`ntt-segment-quarterly.ts`、`ntt-segments.ts`、`ntt-cost-quarterly.ts`、`ntt-capital.ts` を主なデータ構造の参考にする。
- `lib/data/companies/rakuten*.ts` と `shared_plan/rakuten-page-plan.md` を会社別系列の分割、出典、会計期間ラベルの参考にする。
- `lib/data/companies/company-registry.ts` へ登録し、`app/companies/[slug]/page.tsx` の共通描画経路を利用する。UIは既存の共通コンポーネントを使い、会社固有の差分をデータ設定に置く。
- `shared_plan/earnings-profit-drivers-refactor-plan.md` の利益要因契約と出典基準、および `openspec/specs/irinfo/spec.md` の現行コンポーネント順・要件を確認する。

### 2.1 既存コードから追加先を特定する

| 目的 | 既存ファイル・シンボル | KDDIで行うこと |
|---|---|---|
| 会社概要と決算概要 | `lib/data/companies/ntt.ts` の `nttCompany` / `nttEarningsSummary` / `nttPresentation` | `kddi.ts` に同じ役割の `kddiCompany` / `kddiEarningsSummary` / `kddiPresentation` を定義。`Company`、`EarningsSummary`、`Presentation`、`SourceRef` 型を使う |
| 損益・CF時系列 | `lib/data/companies/ntt-quarterly.ts`、履歴は `ntt-quarterly-history.ts` | `kddi-quarterly.ts` と必要なら履歴ファイルを分ける。既存のquarterly builder / schemaを再利用し、会社独自の差分式を重複実装しない |
| セグメント | `ntt-segments.ts` / `ntt-segment-quarterly.ts`、楽天の対応ファイル | KDDI用の系列と `SegmentCompositionView` を作る。正式区分を確認してから作成する |
| FCF | `getFreeCashFlowSeries` 等のNTT実装、`tests/unit/rakuten-fcf.test.ts` | KDDIの入力値で共通FCF builderを使う。定義と出典を系列説明に残す |
| ページ登録と型契約 | `lib/data/companies/company-registry.ts` の `CompanyPageEntry` / `companyPageEntries` | 会社、期間、summary、presentation、comparison、必須earnings項目を登録。`company`/`period`/`summary`/`presentation`は `ntt.ts` の明示型 `Company` / `FiscalPeriod` / `EarningsSummary` / `Presentation`、comparisonは `AnyPresentationComparison` なのでKDDIも既存型を使う。segmentCompositionのみKDDI keyのunion追加が必要。`as unknown as`等で型を迂回しない |
| 一覧導線・静的生成 | `app/page.tsx` の `companyPageEntries.map`、`app/companies/[slug]/page.tsx` のレジストリ検索と `generateStaticParams` | 一覧はレジストリから自動生成される。個別ページrouteを追加せず、registryに登録して `/companies/kddi` が生成されることを確認 |
| 企業登録テスト | `tests/unit/company-registry.test.ts` | slug順、NTT/楽天の既存参照を保ち、KDDIの参照、期間、系列、出典ドメインを追加 |
| 表示・データテスト | `tests/unit/quarterly-values.test.ts`、`tests/unit/schema.test.ts`、`tests/unit/segment-composition.test.ts`、`tests/components/company-page.test.tsx`、`quarterly-chart.test.tsx`、`source-citation.test.tsx` | KDDI固有テストを追加し、共通UIで単位、値表、出典、期間ラベルが表示されることを確認 |
| セグメント型 | `lib/data/segment-composition.ts` の `segmentKeys` / `SegmentKey` とregistryの `SegmentCompositionView<SegmentKey | RakutenSegmentKey>` | KDDIの正式なsegment keyを定義に加え、`company-registry.ts`の `segmentComposition` unionにも加える。既存NTT/楽天の型・表示順を維持 |
| 比較資料 | `lib/data/presentation-comparison.ts` の `createPresentationComparisonSchema` / `AnyPresentationComparison`、楽天例 `lib/data/companies/rakuten-presentation-comparison.ts` | KDDIの比較資料がある場合は会社専用データを定義して共通schemaで検証する。ない場合は既存comparison契約の資料なし表現を確認し、資料や値を捏造しない |
| 利益要因 | `components/earnings-summary/profit-waterfall-chart.tsx`、`components/earnings-summary/earnings-summary.tsx`。summary内の `operatingProfitBridge` / `attributableProfitBridge` を描画 | ブリッジが公式資料で再現可能な場合だけsummaryに追加する。共通描画は変更不要。ブリッジの意味・符号・丸めが検算できなければ初回範囲から外し、計画を更新 |

`CompanyPageEntry.earnings` の必須keyは `quarterlySeries`、`fcfSeries`、`quarterlyMovingAverageSeries`、`fcfMovingAveragePoints`、`movingAverageSources`、`segmentComposition`、`description.periodRange`、`description.methodology`。entry直下では `slug`、`company`、`period`、`summary`、`presentation`、`comparison` も必須。必須フィールドを空配列やゼロで埋めて未実装を隠さず、有効なデータと出典を用意する。任意keyは `segmentQuarterlySeries`、`segmentQuarterlyMovingAverageSeries`、`expenseQuarterlySeries`、`expenseQuarterlyMovingAverageSeries`、`earningsAdjustmentQuarterlySeries`、`capitalQuarterlySeries`、各 `*Sources` / `*Context`、`fcfFinancialAdjustedMovingAveragePoints`、`fcfReceivablesFinancialAdjustedMovingAveragePoints`、`fcfFinancialAdjustmentScope`、`earningsAdjustmentQuarterlyMovingAverageSeries`。定義・比較可能性・出典が揃う場合だけ追加する。

## 3. 公式資料

- [決算短信一覧](https://www.kddi.com/corporate/ir/ir-library/earning) — 四半期・通期の連結業績、財政状態、キャッシュフロー。訂正版が掲載されている場合は訂正版を採用する。
- [2027年3月期 第2四半期決算短信のお知らせ](https://newsroom.kddi.com/ir-news/detail/kddi_ir-1251_4778.html) と[決算短信PDF](https://newsroom.kddi.com/ir-news/assets/2026/kddi_ir-1251_4778/kddi_2027_2qc_QMvjv1.pdf) — 初期実装の最新期候補。PDF内の各表と訂正有無を実装時に確認する。
- [2027年3月期 第1四半期決算短信PDF](https://newsroom.kddi.com/ir-news/assets/2026/kddi_ir-1210_4659/kddi_2027_1qc_fRT19b.pdf) — Q2中間累計からQ1を引いてQ2単独値を求める際、同じ百万円単位のQ1累計値を使う。
- [決算説明会資料・数値データ](https://www.kddi.com/corporate/ir/ir-library/presentation) — セグメント、定性説明、数値データExcelを照合する。
- [業績分析](https://www.kddi.com/corporate/ir/finance/report) — 訂正後数値や業績の説明を照合する。
- [統合レポート2026 財務データ](https://www.kddi.com/content/dam/kddi-com/extlib/files/corporate/ir/ir-library/sustainability-integrated-report/pdf/kddi_sir2026_j_nqm7Ji.pdf) — p.75–77を過年度データの補助照合に使う。23.3、24.3、25.3期は訂正版と照合する。
- [過年度決算・有報の訂正告知](https://newsroom.kddi.com/ir-news/detail/kddi_ir-1114_4386.html) — 訂正対象と公表経緯を確認する。
- [英語版決算短信一覧](https://www.kddi.com/english/corporate/ir/ir-library/earning) — 日本語資料に不足がある場合の補助資料。日本語版との会計用語・数値照合に限定する。

個別資料の公開日は各PDF表紙とIR一覧から確認する。取得日は実際に資料を取得・確認した日付を記録する。2027年3月期Q2は上記の直接資料を確認し、より新しい資料が公表済みなら期間を更新する。

初回の累計値検算用に確認した実数を示す。各値は百万円で、Q1/Q2中間の両短信の「連結経営成績（累計）」に記載。Q2単独値は中間累計からQ1累計を差し引く。

| 指標 | Q1累計 | Q2中間累計 | Q2単独の期待値 |
|---|---:|---:|---:|
| 売上高 | 1,487,316 | 3,052,811 | 1,565,495 |
| 営業利益 | 314,248 | 559,291 | 245,043 |
| 親会社の所有者に帰属する利益 | 195,465 | 363,274 | 167,809 |

Q1 PDFは[こちら](https://newsroom.kddi.com/ir-news/assets/2026/kddi_ir-1210_4659/kddi_2027_1qc_fRT19b.pdf)、Q2 PDFは[こちら](https://newsroom.kddi.com/ir-news/assets/2026/kddi_ir-1251_4778/kddi_2027_2qc_QMvjv1.pdf)。Q2中間累計をQ2単独値として登録しない。3指標を `tests/unit/kddi-data.test.ts` の実fixtureで固定する。

## 4. データ設計と対象範囲

- `lib/data/companies/kddi.ts` に会社情報、最新期の `EarningsSummary`、説明資料の `Presentation` と出典を定義する。
- `kddi-quarterly.ts` に公式資料から確認できた連結損益の四半期系列を置く。基本表示期間は2024年度Q1〜2026年度Q2。4期移動平均用に2023年度Q2〜Q4を保持し、前年同期比較に必要な場合はさらに前の期を追加する。対象の最新期は実装時に公式IRで更新確認する。
- 損益項目はIFRS短信の「売上高」「営業利益」「税引前利益」「親会社の所有者に帰属する利益」等を実際の表示と照合して採用する。IFRS上の売上区分や利益段階の公式名称を確認し、会社概要の指標名と混同しない。
- 累計開示値から四半期単独の損益・CF値を作る場合、Q1は累計値、Q2以降は当期累計から直前四半期累計を差し引く。年度跨ぎの差分を取らない。通期値とQ1〜Q3累計からQ4単独値を導く場合は式と出典を明記する。四半期末の貸借対照表残高は期末値をそのまま保持し、差分処理をしない。
- 現時点の区分候補は「パーソナル」「ビジネス」「その他・調整」。金融事業は独立セグメントとして扱わない。決算説明資料で正式名称・各期の比較可能性を確認し、組織再編・遡及修正がある場合は同一基準の期間だけを同じ系列に含め、変更点を注記する。
- FCFの既存定義 `FCF = 営業CF − 設備投資（有形固定資産・無形資産・投資不動産の取得支出）` に従う。資料上、各支出の定義と値が確認できる場合にのみ計算し、会社公表のFCFがある場合は計算値と別項目として保持して一致を照合する。計算値と公表値を同じ系列として扱わない。投資CF全額を設備投資とみなさず、短信p.14等の金融事業貸出金増減行は個別CF項目として扱い、金融事業全体CFと同一視しない。
- 有利子負債・自己資本、費用内訳、金融収益費用・税の系列は公式資料で比較可能性と定義を確認できた場合のみ追加する。欠損値を推測で補完しない。
- 出典を系列ごとに保持し、共通出典一覧ではURLで重複排除する。原版と訂正版が共存する場合、ラベルに「訂正版」を含め、使用範囲が分かるようにする。

## 5. テクニカルキーポイント

- 企業レジストリに会社情報と利用可能な系列を登録し、既存の共通ページ描画契約に合わせる。データ検証スキーマ、単位、期間ID、出典URLを系列単位で整合させる。
- IFRSの連結財務諸表で使われる項目名を公式短信と照合する。売上高、営業利益、税引前利益、親会社の所有者に帰属する利益等を対象候補とし、会社の開示表記を優先する。日本基準の「経常利益」「親会社株主に帰属する当期純利益」を前提にデータ項目を決めない。
- 3月期の四半期IDと期間ラベルを明示し、累計値・単独値・通期値・期末残高を型とラベルの双方で区別する。損益・CF累計値は年度内の差分で単独四半期値にするが、期末残高は差分を取らない。前年同期比の分母がゼロ以下、または赤字から黒字転換の場合は率を無理に算出しない。
- セグメント合計と連結値の差は内部取引消去・調整額として資料に明示された場合だけ保持する。「その他・調整」は公式区分の範囲を確認して表示する。セグメント再編前後を同列比較しない。金融事業は独立セグメントにせず、CFの個別貸出金行から金融事業CF総額を類推しない。
- FCF、費用、利益ウォーターフォールは、入力値の符号と定義を表示用変換から分離し、合計の検算テストを設ける。
- ページの目次、出典アコーディオン、グラフ代替テーブルなどは共通UIを利用する。ページ固有CSSを増やさず、狭幅表示・キーボード操作・支援技術向けラベルを既存仕様に揃える。

## 6. TDDと画面確認の進め方

各ステップは小さい変更単位で進め、テストを実行するのはオーケストレーター。テストコードはfixerが実装する。

1. **設計確認** — `CompanyPageEntry` の必須フィールド、既存系列のデータshape、`quarterPeriodIds` / `CumulativePeriodId`、summaryスキーマ、comparisonのshape、segment composition keyを読む。各ファイルの列挙型や会社別unionの追加箇所を一覧化する。資料にない指標はテストにも実装にも作らない。
2. **四半期データと累計変換** — `tests/unit/kddi-data.test.ts` を先に書き、累計値、Q1同値、Q2差分、period ID、source URL/単位、BS残高の非差分を検査する。上表の3指標についてQ2単独期待値を固定する。仮fixtureとして累計 `100, 230, 390, 520` から `100, 130, 160, 130` を得るテストも加えてよいが、KDDI実データと明確に分ける。FY切替時に前年度累計を差し引かないケースを確認する。Redで期待した失敗を見てから四半期データとsummaryを実装しGreenにする。
3. **移動平均履歴** — 表示期間は2024年度Q1〜2026年度Q2、4期移動平均用の履歴は2023年度Q2〜Q4。Q2単独値は同年度Q1累計を引く。`tests/unit/kddi-data.test.ts` で履歴期間を含む4期窓の最初の値を検査してから、`kddi-quarterly.ts` と必要な履歴データを実装する。2023年度Q2を単独値に変換するには同年度Q1累計も公式資料から収集し、根拠資料をsourceに記録する。四半期末BS残高はそのまま保持する。
4. **FCFとセグメント** — `tests/unit/kddi-data.test.ts` 等にFCF算式、各投資支出の符号・単位、会社公表FCFと計算FCFの分離を検査するテストを先に書く。セグメントの期別合計が資料記載の連結調整後合計と一致するテスト、報告区分変更期を混同しないテストもデータ実装前に書く。Redを確認後、FCF系列、segment compositionと必要なセグメントデータを実装する。金融CF明細の貸出金増減は金融事業の総CFとして使わない。
5. **出典と訂正** — 各pointまたはsource groupの出典URL保持と、訂正対象期で訂正版を採用し原版と混在させないことを検査するテストを先に書く。Redを確認後、出典を系列へ関連付けてデータを実装する。`retrievedAt` は実際に取得・確認した日付とする。
6. **registryとトップ導線** — 必須seriesが揃ってから `tests/unit/company-registry.test.ts` にKDDI登録を追加する。slug順は既存2社の末尾に追加し `ntt, rakuten, kddi` を維持する。KDDIの参照、必須earnings keys、系列件数、periodRange、公式IRドメインの出典を確認する。テスト実行後にregistry entryを追加する。company/period/summary/presentation/comparisonの既存共通型は維持し、`segment-composition.ts`のKDDI key定義とregistryのsegment unionだけ必要に応じて拡張する。NTT/楽天entryとseriesが不変であることを確認する。
7. **UI契約** — registryから `/companies/kddi` が解決され、トップの一覧にも1項目表示されることをコンポーネントテストで確認する。summaryに利益ブリッジがない場合の表示、出典リンク、単位ラベル、期間ラベルも確認する。
8. **Refactor** — データの分割、共通関数再利用、命名を整える。既存企業のデフォルトと期間を変えず、重複したKDDI専用アルゴリズムが残っていないか確認する。
9. **frontend-design確認** — 既存のNTT・楽天ページとトップをブラウザで比較し、既存余白・色・文字サイズ・チャートを利用する。PC幅とモバイル幅で、長い3月期ラベル、単位、グラフと代替値表、出典アコーディオン、キーボード操作、フォーカス、コントラスト、SVG名を確認する。画面固有CSSは必要性を記録してから追加する。
10. **仕様同期** — `openspec/specs/irinfo/spec.md` のData Sources / Data Flow / Component Tree / Requirementsを更新する。Requirementsには少なくとも以下のWHEN/THENを書く。
    - WHEN 利用者がKDDIページを開く THEN 3月期の期間ラベル、百万円等の単位、使用資料への出典が確認できる。
    - WHEN Q2以降の累計開示値を表示系列へ変換する THEN 同一年度の直前累計との差を単独四半期として表示し、BS期末残高は差し引かない。
    - WHEN 訂正対象期の数値を表示する THEN 訂正版を採用し、原版と混在しない。
    - WHEN セグメント区分・指標定義が期中に変わる THEN 比較可能な期間だけを同系列で比較し、範囲変更を注記する。

### 6.1 各ステップの実行コマンドと判定

| 段階 | コマンド | 次へ進む条件 |
|---|---|---|
| 対象テストのRed確認 | `pnpm exec vitest run tests/unit/kddi-data.test.ts tests/unit/company-registry.test.ts` | 新規KDDIテストは未実装の理由で失敗し、既存NTT/楽天の期待値変更を要求していない |
| unit/componentのGreen確認 | `pnpm test` | 全テスト成功 |
| 型契約 | `pnpm typecheck` | エラー0件。必要なunion/型更新が最小範囲 |
| 静的生成・本番出力 | `pnpm build` | build成功し、`/companies/kddi` がstatic paramsに含まれる |
| ブラウザ確認 | dev serverを起動してトップと `/companies/kddi` をPC/モバイルviewportで開く | console errorなし。画面確認項目に欠落なし |

`package.json`にlint scriptはないため、存在する前提でlintコマンドを追加しない。失敗時は最初の失敗を小さく切り分け、無関係なテスト期待値を緩めない。テストを追加したfixerは実行結果を検証済みと報告せず、実行担当が独立に実行する。

## 7. 検証ゲート

- 会社レジストリとKDDI固有のデータテスト。既存期待値も維持する。
- `pnpm test`
- `pnpm typecheck`
- `pnpm build`
- `/companies/kddi` とトップページをブラウザで確認し、狭幅表示、期間・数値・出典、グラフのアクセシビリティを確認する。
- 仕様書と実装の差分、未確認の資料・指標が残っていないことを確認する。

## 8. 資料確認後に確定する事項

- 2027年3月期Q2資料より新しい決算発表の有無、対象系列の開始期、説明資料の直接URLと公開日。
- KDDIの採用するセグメント区分と、過年度比較の遡及修正状況。
- FCF・設備投資の会社定義と、投下資本・費用・利益ブリッジとして十分な内訳があるか。
- 2026年3月の訂正が各系列・各期間に与える具体的影響。

確認できない指標は初回表示対象から外し、出典が確定してから追加する。

## 9. 実装を止めて資料を再確認する条件

- 訂正対象期で原版・訂正版どちらを採用すべきか決められない場合、その期の値を入れず訂正告知と最新版資料を照合する。
- Q1と中間累計で会計基準、通貨単位、連結範囲が同じと確認できない場合、差分でQ2単独値を作らない。
- 会社公表値と資料内の小計が丸め差を超えて一致しない場合、値を丸めて合わせず、表・注記・単位を確認して出典と説明を追加する。
- 四半期IDやセグメントkeyが共通型で表現できず、型を迂回する必要が出た場合、先に共通契約の型変更と影響範囲を確認する。
- 任意系列のデータまたはUIに根拠のないゼロ・推定値を必要とする場合、その系列を初回実装から外す。
