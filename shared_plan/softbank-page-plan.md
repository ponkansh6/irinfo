# ソフトバンク株式会社（9434）企業ページ追加 実装計画

## 1. ゴールと完成条件

- 企業一覧から `/companies/softbank` を開けるようにし、既存NTT・楽天・KDDIページと同じ共通画面で会社概要、最新決算概要、連結四半期推移、FCF、セグメント比較、説明資料、出典を表示する。
- 対象はソフトバンク株式会社（証券コード9434、通信事業）とする。ソフトバンクグループ株式会社（9984）のデータやURL、期間を混在させない。
- 同社は3月決算、IFRS適用。表示は公式資料に合わせて「2027年3月期 第2四半期（中間期）」などとし、内部IDと画面ラベルを混同しない。決算短信の最新確認時点は2026年12月14日。2027年3月期Q2（内部ID候補 `fy2026-q2`）までを初期対象とし、着手時点でより新しい資料が公開済みならその実在期まで更新する。
- 会社固有の数値は公式資料から転記し、各系列の出典URL、資料名、資料種別、取得確認日を保持する。出典未確認の値、推測値、欠損をゼロで代用した値を追加しない。
- 3月期・IFRSの期間と勘定名、累計値から単独四半期値への変換、セグメント変更、FCF定義をデータ・説明文・テストで一貫させる。
- `openspec/specs/irinfo/spec.md` の Data Sources、Data Flow、Component Tree、Requirements を更新し、要件に WHEN/THEN シナリオを追加する。
- 完了時はテスト、型チェック、本番ビルドを通し、トップ一覧・新ページ・既存3社のページに回帰がないことを確認する。

## 2. 既存実装を読む順番と変更対象

実装前に、次のファイルを指定順で読み、現在の公開APIと型を確認する。計画作成時に存在を確認できた箇所を記したが、着手時点の実コードを正とする。

1. `lib/data/companies/company-registry.ts` の `CompanyPageEntry` と `companyPageEntries`
2. `lib/data/companies/kddi.ts`、`kddi-quarterly.ts`、`kddi-segments.ts`、`kddi-presentation-comparison.ts`
3. `lib/data/companies/ntt-quarterly.ts`、`rakuten-quarterly.ts`、各 `*-segments.ts`
4. `lib/data/quarterly.ts`、`lib/data/segment-composition.ts`、`lib/data/schema.ts`、`lib/data/presentation-comparison.ts`
5. `app/page.tsx`、`app/companies/[slug]/page.tsx`、`components/` の企業ページ・チャート・出典表示
6. `tests/unit/company-registry.test.ts`、各社data test、`tests/components/company-page.test.tsx` と企業別ページテスト
7. `openspec/specs/irinfo/spec.md` と `openspec/config.yaml`

主要な追加先は以下のとおり。

| 目的 | 追加・変更対象 | 実装内容 |
|---|---|---|
| 会社・最新決算概要 | 新規 `lib/data/companies/softbank.ts` | `softbankCompany`、`softbankEarningsSummary`、`softbankPresentation`、会社情報と最新期の公式出典を定義する。既存の `Company`、`FiscalPeriod`、`EarningsSummary`、`Presentation`、`SourceRef` 型を使用する。 |
| 連結四半期損益・FCF | 新規 `lib/data/companies/softbank-quarterly.ts` | `CumulativeRecord` と共通 `getQuarterlySeries`、`buildQuarterlyMovingAverageSeries`、FCF builderを使う。会社専用の累計差分ロジックを作らない。 |
| セグメント構成 | 新規 `lib/data/companies/softbank-segments.ts` | 公式報告セグメントと比較期間を検証し、共通composition schema/builderで表示用比較を作る。必要な場合のみ四半期セグメント系列も別ファイルにする。 |
| 説明資料比較 | 新規 `lib/data/companies/softbank-presentation-comparison.ts` | 会社別の比較資料が公式に存在し、共通schemaに合う場合だけ定義する。資料なしを値や空の偽資料で埋めない。 |
| registry・ページ導線 | `lib/data/companies/company-registry.ts` | 会社のimportとentryを追加する。`company`等の共通型を維持し、必要な場合だけsegment keyの型unionを追加する。 |
| segment validation | `lib/data/segment-composition.ts` | 9434固有のsegment key/schema/period IDが必要なら、NTT・楽天・KDDIの定義を壊さず追加する。既存標準keyへの誤流用をしない。 |
| tests | 新規 `tests/unit/softbank-data.test.ts`、必要に応じて `tests/unit/softbank-segments.test.ts`、`tests/components/softbank-page.test.tsx`。既存 `tests/unit/company-registry.test.ts` と `tests/components/company-page.test.tsx` を更新 | 実値、累計変換、会計年度ラベル、FCF定義、segment調整・期間、source domain、registry追加を検査する。 |
| 仕様 | `openspec/specs/irinfo/spec.md` | データソース、データフロー、コンポーネントツリー、企業ページ要件を反映しWHEN/THENを追記する。 |

ルートは `app/companies/[slug]/page.tsx` のregistry検索と `generateStaticParams` を再利用する。個別routeを新設しない。トップの企業一覧も `app/page.tsx` のregistry mapから生成されるため、表示側に会社名やリンクを重複ハードコードしない。

`CompanyPageEntry.earnings` には `quarterlySeries`、`fcfSeries`、`quarterlyMovingAverageSeries`、`fcfMovingAveragePoints`、`movingAverageSources`、`segmentComposition`、`description.periodRange`、`description.methodology` が必須。出典のない空系列やゼロ系列で必須契約を形式的に埋めず、初回表示に必要な根拠データをそろえる。

## 3. 公式資料と数値照合の基準

- [ソフトバンク株式会社 IR FAQ](https://www.softbank.jp/corp/ir/faq/) — 会社情報、3月決算、IFRS適用を確認する。
- [決算短信一覧](https://www.softbank.jp/corp/ir/documents/financial_reports/) — 通期・四半期の公式一次資料。四半期業績は決算短信を基本資料とする。
- [2027年3月期 第2四半期決算短信 PDF](https://www.softbank.jp/corp/set/data/ir/documents/financial_reports/fy2026/pdf/sbkk_financial_report_20261109.pdf) — 最新中間期の連結損益、財政状態、CF、前年同期比較を確認する。
- [2027年3月期 第2四半期 決算データシート PDF](https://www.softbank.jp/corp/set/data/ir/documents/presentations/fy2026/results/pdf/sbkk_earnings_datasheet_pdf_20261109.pdf) — 四半期別セグメント売上・利益と補助内訳を確認する。後続の最新資料が公開済みなら一覧から対象期を更新する。
- [決算説明会資料・決算データシート一覧](https://www.softbank.jp/corp/ir/documents/presentations/) — 報告セグメント、四半期別セグメント実績、会社公表指標、定義を決算短信と照合する。各リンク先の実際の対象期と版を確認する。
- [四半期ハイライト](https://www.softbank.jp/corp/ir/financials/highlights_quarter/) と [四半期業績分析](https://www.softbank.jp/corp/ir/financials/analytics_quarter/) — 表示値の補助照合。一次資料の代用にしない。
- [有価証券報告書・半期報告書](https://www.softbank.jp/corp/ir/documents/security_reports/) — 年次・半期の詳細、会計方針、四半期報告書制度の注記を確認する。

資料のURLを保存する前に、PDF表紙の対象期間・公表日・単位・訂正版の有無を目視確認する。リンク切れやIRサイトの資料差し替えがあれば、決算短信一覧から同じ対象期の最新版を開き、確定URLに置き換える。`retrievedAt` は実際に取得確認した日付にする。

### 3.1 決算短信の照合fixture

2027年3月期第2四半期（2026年4月〜9月、累計）の連結決算短信から、次の値を `百万円` 単位の照合値として使用する。

| 指標（公式表記を再確認する） | Q2累計値（百万円） |
|---|---:|
| 売上高 | 3,798,747 |
| 営業利益 | 642,134 |
| 親会社の所有者に帰属する中間利益 | 364,547 |

これらはQ2累計値であり、Q2単独値ではない。Q2単独値を作るテストでは同じ期のQ1累計値を同じ短信体系から確認し、Q2累計からQ1累計を引いた期待値を固定する。Q1値を取得できない場合はQ2単独期待値を推測せず、Q1一次資料を確認するまでそのテストを完了扱いにしない。

通期照合の追加例として、2026年3月期の公式決算短信では売上高7,038,680百万円、営業利益1,042,576百万円、親会社の所有者に帰属する当期利益550,759百万円。単位を億円に変換して表示する場合は、売上高約70,387億円、営業利益約10,426億円、当期利益約5,508億円となる。表示の丸め桁と単位をテストで明確にし、百万円値との数値誤差を混同しない。

公式データシートの例では、FY2025のコンシューマ売上四半期値717.8、757.9、777.6、761.8（十億円）の合計は3,015.1十億円。データシート上で指標名・期・単位を再確認し、セグメント年間合計と照合する例に使う。転記値を百万円に正規化する場合は1十億円=1,000百万円とし、丸められた公表値の合計が決算短信と一致しない場合は丸め誤差を記録して無理に一致させない。

## 4. データ仕様と収録範囲

### 4.1 会社・最新概要

- `softbank.ts` のslugは `softbank`、tickerは文字列 `9434`、表示名は `ソフトバンク株式会社`。会社の公式IRページをcompany sourceとして設定する。
- `FiscalPeriod` は2027年3月期Q2中間（内部ID候補 `fy2026-q2`）を表す。IDの年と表示年は一対一に対応すると決めつけず、既存 `quarterPeriodIds` の意味と `labelFor` の実装を参照して定義する。
- `EarningsSummary` の指標名は短信上の正式名称を確認して選ぶ。IFRS企業なので「経常利益」「親会社株主に帰属する当期純利益」を慣例から追加しない。中間利益を通期利益と誤表示しない。
- `Presentation` は直近の公式説明会資料がある場合のみ設定し、対象期、資料名、公式URLを正確に対応させる。

### 4.2 四半期業績と履歴

- まず表示系列を2024年3月期Q1〜2027年3月期Q2のように、既存企業の画面表示範囲と移動平均に必要な開示履歴を調べて決める。比較可能な連結損益値がそろう最初の期を一次資料で確認し、実装時の最新開示期も再確認する。
- 1期ごとに `periodId`、公式期間名、metric key、百万円単位の累計値、対応するsourceを結び付ける。最低限、売上高、営業利益、親会社所有者帰属利益について、対象期間全期を埋める。
- `getQuarterlySeries` の契約に合わせて `CumulativeRecord` を作る。Q1単独値はQ1累計と同じ。Q2/Q3単独値は同年度の直前累計を差し引く。Q4単独値を表示するなら通期値からQ3累計を差し引く。別年度の値を差し引かない。
- 損益・CFは累計開示から単独四半期へ変換する。BSは期末残高なので差分しない。BS系列を追加する場合は既存のchart/data contractに合うか先に確認する。
- 会社資料の表示単位が十億円や億円の場合、正規化係数を明示して百万円にそろえる。ソースの丸め幅を記録し、逆算した細かい精度を実績として見せない。
- `labelFor` とchart `yearGroups` の末尾範囲が全表示point数に合うことを確認する。`endIndex` がinclusiveかexclusiveかは既存builder/schemaと既存データのテストで確認し、ハードコードした範囲のズレを検査する。
- 四半期移動平均は既存builderで作成する。初回の表示範囲先頭から4期平均を表示するには直前3期分の根拠データを収集する。履歴を見せない場合も `movingAverageSources` に履歴根拠を含める。

### 4.3 セグメント

- 最新資料での報告セグメントは、コンシューマ、エンタープライズ、ディストリビューション、メディア・EC、ファイナンスの5区分。会社表示名・売上指標・セグメント利益の正式名称は対象PDFで確認してからschemaへ固定する。
- `segment-composition.ts` の既存標準、楽天、KDDI各keyは会社ごとに別schemaである。9434の区分は既存keyを流用せず、会社専用keyとschema/builderが必要か判定する。registry unionとparseテストも合わせて更新する。
- 比較対象は同じ基準で開示された2期間を選ぶ。2027年3月期Q1からエンタープライズ売上の補助内訳が「モバイル・固定・ソリューション等」から「通信・ソリューション・クラウド・AI」へ変更され、前年値が遡及修正された旨を資料で確認する。報告セグメント5区分自体と補助内訳を混同しない。補助内訳を系列化するなら遡及修正済み比較値だけを同じ系列にし、変更注記を表示する。
- セグメント売上と利益は累計値か四半期値かを確認し、compositionに表示する比較期間の基準（Q2累計等）を明記する。セグメント合計、消去・調整、連結営業利益の関係を資料どおりテストし、調整額をセグメントに勝手に配賦しない。
- セグメント表示期間が `fy2025-q2` と `fy2026-q2` 等の期IDに制限される既存schemaを見てからSoftBankの期間IDを設計する。期間名だけを変えた同値の複製を作らない。

### 4.4 FCF・会社公表指標

- 共通FCF表示が使う現在の算式を `lib/data/quarterly.ts` とNTT・楽天・KDDIの実装で確認する。現行の会社別実装では「営業活動によるCF − 設備投資」で、設備投資の対象資産範囲が会社ごとに異なる。9434の資料で有形固定資産・無形資産等の取得支出を別々に確認して算出する。
- 決算短信の営業CFは累計値。取得支出が負号表示でもFCF計算入力を正の支出額にするなど、既存builderが期待する符号を確認し、支出を二重に減算しない。
- ソフトバンク公表FCFが「営業CF＋投資CF」等の別定義で開示される場合、共通画面の設備投資控除FCFとは別指標として出典・定義を分ける。会社公表値を既存算式の計算値にすり替えない。定義が十分開示されない場合は共通FCFを作らず、不足情報を計画更新に記す。
- 金融事業の貸付金増減や営業CF/投資CFの全額を設備投資とみなさない。金融事業全体のFCFを単一のCF明細から推定しない。
- FCF移動平均も共通builderを使い、初期3四半期の履歴が計算範囲に含まれるか確認する。

### 4.5 系列変更・株式分割・比較

- 2024年10月の1対10株式分割について、会社資料では前年EPSにも分割を遡及反映している。EPSを表示する場合は各対象期の資料の調整済み表記を採用し、他の1株指標も遡及調整の有無を確認する。連結売上や利益の額を株式分割に合わせて変更しない。
- 2027年3月期Q1からのエンタープライズ内訳変更は、報告セグメント変更と別の注記として扱う。変更前後を比較する補助系列は、前年遡及修正値を確認してからつなぐ。
- 同じ系列の過年度値が後日遡及修正された場合、比較資料の修正値と当初公表値を混ぜない。データに使用版・注記・source URLを記録する。
- 前年同期比を計算する場合、分母が0以下または黒字/赤字転換で意味のある比率にならないケースを既存helperの契約に従って処理する。率をゼロや無限大にしない。

## 5. テクニカルキーポイント

1. **内部期IDと会社表示年の対応** — `quarterPeriodIds` は共通型の許容期間一覧である。`fy2026-q2` が2027年3月期Q2を指す既存慣習を読み、対応表をテストする。FY表記、決算年、資料内「2026年度」を混同しない。
2. **累計値の差分は会計年度内のみ** — `CumulativeRecord` を共通関数に渡し、Q1=累計、Q2以降=当期累計−同年度直前累計。Q4は通期−Q3累計。年度をまたぐ引算やQ2累計の単独Q2表示はバグとしてテストで禁止する。
3. **IFRS名と型キーの分離** — 型の既存key `operatingRevenue` 等を使う場合でも、画面ラベル・説明は短信の正式名称を使う。日本基準固有の指標名を移植しない。
4. **数値単位と丸め** — 保存単位を既存series契約に合わせ、入力資料が十億円/億円なら変換式を明記。公式データシートの丸め値と百万円単位短信との小差は、検算許容差と説明を設ける。暗黙の`Math.round`を複数層に重ねない。
5. **sourceの追跡性** — 各系列pointの `source` と `sources` に公式URL・資料名・docType・実取得日が入る。ドメイン検査では9434のIR公式ドメインを期待し、KDDI/ソフトバンクグループ（9984）を誤混入させない。
6. **セグメントの型安全** — 9434は5区分で既存3社のキー数・名称・調整定義と異なる。専用schema、period ID、ordered keys、合計検証を追加し、`as unknown as`で回避しない。共通画面へ渡す表示型のunionを最小変更で拡張する。
7. **FCFの定義差** — 共通FCFの設備投資対象と会社公表FCFは同一とは限らない。定義をnote/methodologyへ残し、営業CF・各取得支出・計算結果を個別にテストする。会社公表値を比較するテストは別欄で行う。
8. **静的生成** — `companyPageEntries` の登録を入口とし、企業一覧と `generateStaticParams` の両方に反映される。新たなslug専用routeやページ内の会社別分岐を増やさない。
9. **チャート期間設定** — 各系列point数、`periodIds`、yearGroupsのstart/end index、rangeLabel/latestNoteを一致させる。表示対象と移動平均履歴を混同せず、系列外履歴をチャートへ誤表示しない。
10. **UIとアクセシビリティ** — 既存企業ページの共通コンポーネント、タイポグラフィ、色、余白、出典アコーディオン、グラフ代替表を再利用する。数値テーブル、長い日本語期間名、source linkが390px幅で欠けないこと、フォーカス可能性と適切なラベルを確認する。

## 6. TDD手順（縦切り）

テスト実装を行う担当とテスト実行・結果確認を行う担当を分離する。各Redでは「新規仕様の失敗」を一件ずつ確認する。import自体が見つからないための失敗はRedの証明にせず、必要なexport/fileの骨組みを先に置いてから同じテストを再実行する。既存テストの失敗は別途原因を分け、新規要件に合うよう既存期待値を弱めない。

### Slice A — period/source/会社概要

1. `tests/unit/softbank-data.test.ts` に、会社名、slug、ticker、3月期、IFRS、source公式URL、Q2中間期ラベルを検査するテストを書く。
2. テスト実行担当が新規期待値のRedを確認する。import not foundだけならdata moduleの空でない型付き骨組みを作り、同じコマンドを再実行する。
3. `softbank.ts` とsourceを実装しGreenにする。
4. schema parse、`period`とsummary periodの同一性、最新資料URL、EPSを含める場合の株式分割調整注記をテストする。

### Slice B — 損益累計値と単独四半期値

1. 実数fixtureとして2027年3月期Q1/Q2の売上高・営業利益・親会社所有者帰属利益の累計値を一次資料から固定する。Q2の3数値は本書3.1の値。
2. テストを先に書き、Q1の単独値=Q1累計、Q2単独値=Q2累計−Q1累計、periodId、単位、source URL、対象FYをassertする。既存のほかのFYについてもQ1→Q2切替で年度をまたがないfixtureをひとつ用意する。
3. Redを確認後、`softbank-quarterly.ts` に `CumulativeRecord`、公式label、source mapping、`getQuarterlySeries` 設定を実装する。
4. 2026年3月期通期値とデータシート四半期合計を独立照合する。元資料の丸め幅を考慮した許容差以外で期待値を広げない。

### Slice C — 履歴と4期移動平均

1. 表示範囲と前3期の履歴範囲、point countをtestで固定する。履歴sourceがMA source collectionに含まれることも確認する。
2. Redを確認し、必要な履歴CumulativeRecordを公式資料から収集する。累計差分に必要な前年Q1も取得する。
3. 共通 `buildQuarterlyMovingAverageSeries` を呼び、独自のrolling averageを実装しない。期待される最初の移動平均と表示範囲をfixtureで固定する。

### Slice D — FCFとセグメント

1. FCFテストを先行する。対象CF四半期、正規化後設備投資支出、`営業CF − 設備投資`、四半期単独値、sourceと定義noteを検査する。会社公表FCFが別定義なら両者を混ぜていないことも検査する。
2. segment testでは5区分の順序・表示名・期間、売上合計、セグメント利益、消去/調整から連結値への対応、前年遡及修正noteを固定する。公式資料に存在しない精度や分割をテストデータへ追加しない。
3. Red確認後、`softbank-quarterly.ts` のFCF部分と `softbank-segments.ts` を実装し、共通builder/schemaでGreenにする。
4. 4期FCF平均、2期間composition、5区分専用schemaの成功/失敗ケース（欠落key、順序違い、合計不一致、source欠落）をテストする。

### Slice E — registryと画面契約

1. `tests/unit/company-registry.test.ts` にslug列の末尾 `softbank`、会社情報、最新期間、四半期/FCF/MAのpoint count、segment composition、methodology、IR source domainのテストを追加する。
2. registry側import/export不足の失敗を実データ不一致と混同しない。Redが期待どおりなら `company-registry.ts` に必要なimport/entryだけ加える。
3. `tests/components/company-page.test.tsx` と新規 `softbank-page.test.tsx` で共通表示を確認する。正式社名、ticker、3月期ラベル、単位、出典リンク、Q2中間累計の誤表示なし、一覧導線を確認する。
4. `/companies/softbank` の解決はregistry経由を使い、`app/companies/[slug]/page.tsx` に会社別caseを足さない。

### Slice F — Refactor、frontend-design、OpenSpec

1. テストGreen後にだけ重複・source mapping・label生成を整える。外部API型を変えず、既存会社の期間・表示・値が変わらないことを回帰テストで保護する。
2. `frontend-design` の既存プロダクトUI手順に従い、NTT・楽天・KDDIと並べて会社詳細ページを確認する。既存tokens・共通chart・table・出典UIを使い、不要な専用装飾やCSSを追加しない。
3. ブラウザ確認は幅1440px、768px、390pxでトップ一覧と `/companies/softbank` を確認する。ページ見出し、5区分ラベル、期間と単位、チャート、代替テーブル、出典アコーディオン、横はみ出し、focus/keyboard、リンク、console errorを確認する。
4. `openspec/specs/irinfo/spec.md` を更新し、少なくとも以下のWHEN/THENを追加する。
   - WHEN 利用者が9434の企業ページを開く THEN 3月期・IFRSに沿う期間ラベル、指標名、単位、公式出典が表示される。
   - WHEN 利用者が四半期業績を見る THEN Q1は累計と同額、Q2以降は同年度の直前累計との差として単独四半期値が表示される。
   - WHEN 利用者がQ2中間期を確認する THEN 中間累計をQ2単独値と取り違えず、単独値と累計の別が画面説明で判別できる。
   - WHEN 利用者がセグメント構成を確認する THEN 公式5区分と調整後連結値が資料の範囲で表示され、補助内訳の変更は比較可能な遡及修正値とともに注記される。
   - WHEN FCFを表示する THEN 設備投資控除による計算値と会社公表FCFが異なる定義なら別の値として区別され、使用した算式と出典が表示される。
   - WHEN 利用者が狭い画面でページを開く THEN 期間、指標、出典、グラフ代替情報が読め、横はみ出しや操作不能がない。

## 7. 検証コマンドと担当

`package.json` に存在するscriptsは `test`、`typecheck`、`build`。lint scriptはない。存在しないlint scriptを追加・実行する前提にしない。

| ゲート | コマンド／確認 | 合格条件 |
|---|---|---|
| 対象Red | `pnpm exec vitest run tests/unit/softbank-data.test.ts tests/unit/company-registry.test.ts` | 新規仕様の期待失敗を確認する。import欠落のみなら骨組み後に同じコマンドを再実行する。 |
| 対象Green | `pnpm exec vitest run tests/unit/softbank-data.test.ts tests/unit/softbank-segments.test.ts tests/unit/company-registry.test.ts tests/components/softbank-page.test.tsx` | 新規テスト合格。実際に作成しなかった任意test pathはコマンドから除く。 |
| 全テスト | `pnpm test` | 全unit/component test成功。NTT・楽天・KDDIの既存期待値を弱めていない。 |
| 型 | `pnpm typecheck` | `tsc --noEmit` エラーなし。segment union等の型変更が必要最小限。 |
| 本番出力 | `pnpm build` | build成功。`/companies/softbank` がstatic paramsに含まれ、一覧から参照できる。 |
| 画面 | ブラウザで1440/768/390pxを確認 | 重大なconsole error、文字切れ、グラフ欠落、横はみ出し、操作不能がない。 |
| 仕様 | `openspec/specs/irinfo/spec.md` を差分確認 | Data Sources/Data Flow/Component Tree/Requirementsが新しい実装と一致し、WHEN/THENがある。 |

テストを実装した作業者は実行結果を自身で検証済みと報告しない。検証担当はテストを独立に実行し、Red/Greenの実際の出力を確認する。コマンド失敗時は最初の失敗と原因を分け、無関係なテストや型を変更して通さない。

## 8. 完了チェックリスト

- [ ] `/companies/softbank` がregistry経由で表示され、トップ一覧にも9434が1件載る。
- [ ] 会社名・ticker・3月期・IFRS・最新決算期が公式資料に一致する。
- [ ] 決算概要と四半期系列が中間累計/単独四半期を区別し、実数fixtureで検算できる。
- [ ] 表示用四半期損益・FCFの各pointにsourceがある。取得日が資料を実際に見た日である。
- [ ] 四半期の単独値化は同一年度内のみ。Q4・期末残高に誤差分処理がない。
- [ ] 4期MAに必要な先行履歴と出典がある。
- [ ] segmentは正式5区分、比較可能な期間、合計・調整、変更注記がテストで保証される。
- [ ] FCF計算値と会社公表値の定義差が明示され、投資CF全額や金融事業貸出金を設備投資と誤認していない。
- [ ] 株式分割後のEPS等を表示する場合、遡及調整方針と出典が説明される。
- [ ] 仕様書、テスト、型チェック、build、1440/768/390px画面確認が完了する。
- [ ] 変更内容が9434の追加範囲内で、既存会社のデータ・表示・型契約を維持している。
