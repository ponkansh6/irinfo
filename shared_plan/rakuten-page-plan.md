# 楽天グループ株式会社ページ追加 実装計画

## 1. ゴールと完成条件

- `/companies/rakuten` を追加し、楽天グループ株式会社（証券コード `4755`）の決算概要、四半期別業績、FCF、セグメント構成、前期と当期の見解、出典一覧を表示する。
- 既存の `/companies/ntt` とトップページの NTT 表示・文言・型契約を変えない。NTT 用の既存 export とテスト期待値は wrapper/default で維持する。
- 数値・日付・URLは検証済みデータのみを使う。PDF本文から確定できていない `publishedAt` や見解本文は推測しない。
- 期間表記は公式表記の `2026年12月期` を採用する。3月期を連想させる `2026年度` は楽天ページのラベル・説明・注記に使わない。セクション見出しやルートの共通文言は変更しない。
- 検証ゲート:
  - `npm test` (`vitest run`): 既存 `172 tests` をすべて通過させ、追加したテストも通過させる。
  - `npm run typecheck` (`tsc --noEmit`): 型エラーなし。
  - `npm run build` (`next build`): ビルド成功。
  - 差分は仕様書・計画・実装ファイルに限定し、意図しないファイル変更がないことを確認する。

## 2. データファイル設計

### 2.1 新規: `lib/data/companies/rakuten.ts`

- `RETRIEVED_AT = "2026-11-29"`、`KESSAN_BASE_URL = "https://corp.rakuten.co.jp/investors/assets/doc/documents/"`、`OFFICIAL_IR_URL = "https://corp.rakuten.co.jp/investors/"` を定義する。
- `rakutenCompany: Company`
  - `slug: "rakuten"`
  - `name: "楽天グループ株式会社"`
  - `ticker: "4755"`
  - `officialIrUrl: OFFICIAL_IR_URL`
  - `updatedAt: RETRIEVED_AT`
- `rakutenPeriod: FiscalPeriod`
  - `id: "fy2026-q3"`
  - `fiscalYear: 2026`
  - `quarter: 3`
  - `label: "2026年12月期 第3四半期（累計）"`
  - `isCumulative: true`
- `rakutenKessanSource: SourceRef`
  - `label: "2026年12月期 第3四半期決算短信"`
  - `url: ${KESSAN_BASE_URL}26Q3tanshin_J.pdf`
  - `retrievedAt: RETRIEVED_AT`
  - `docType: "決算短信"`
- `rakutenPresentationSource: SourceRef`
  - `label: "2026年12月期 第3四半期決算説明資料"`
  - `url: ${KESSAN_BASE_URL}26Q3PPT_J.pdf`
  - `retrievedAt: RETRIEVED_AT`
  - `docType: "決算説明資料"`
- `rakutenEarningsSummary: EarningsSummary`
  - `period: rakutenPeriod`
  - `sources: [rakutenKessanSource]`
  - `metrics` は単位「百万円」で次を保持する。

| key | label | value | previousValue / yoyPercent |
| --- | --- | ---: | --- |
| `operatingRevenue` | 売上収益 | `2_006_118` | 前期 `1_787_635`、yoy は小数第1位に丸める |
| `operatingIncome` | 営業利益 | `89_924` | 前期 `1_346`、yoy は小数第1位に丸める |
| `pretaxIncome` | 税引前四半期利益 | `19_188` | yoy なし |
| `netIncomeAttributableToOwners` | 親会社の所有者に帰属する四半期利益 | `-73_638` | 前期 `-151_294`、`yoyPercent: null` |
| `basicEarningsPerShare` | 基本的1株当たり四半期純損失 | `-33.81` | 単位「円」 |
| `totalAssets` | 総資産 | `28_953_847` | yoy なし |
| `totalEquity` | 資本合計 | `1_177_754` | yoy なし |
| `shareholdersEquity` | 親会社所有者に帰属する持分 | `761_393` | yoy なし |
| `equityRatio` | 親会社所有者帰属持分比率 | `2.6` | 単位「%」 |

- `rakutenPresentation: Presentation`
  - `id: "rakuten-fy2026-q3-presentation"`
  - `title: "2026年12月期 第3四半期決算説明資料"`
  - `documentUrl: ${KESSAN_BASE_URL}26Q3PPT_J.pdf`
  - `sources: [rakutenPresentationSource]`
  - `summaryPoints` は `.tmp/rakuten/26Q3PPT_J.pdf` と `26Q3transcript_J.pdf` から抜き出した事実のみを入れる。各 point の `sourceUrl` は PPT または transcript の URL、`retrievedAt` は `RETRIEVED_AT`。
  - `publishedAt` は PDF 表紙またはメタデータから取得して確定する。確定できない場合は実装を進めず、推測値を入れない。

### 2.2 新規: `lib/data/companies/rakuten-quarterly.ts`

- 11期間の累計PL値を保持する。期間 id とラベルの対応は `24Q1`〜`26Q3` の公式短信コードに合わせる。

| id | label | 売上収益 | 営業利益 | 親会社所有者帰属四半期利益 |
| --- | --- | ---: | ---: | ---: |
| `fy2024-q1` | 2024年12月期Q1 | `513_624` | `-33_272` | `-42_394` |
| `fy2024-q2` | 2024年12月期Q2 | `1_050_908` | `-51_603` | `-75_962` |
| `fy2024-q3` | 2024年12月期Q3 | `1_617_621` | `-51_066` | `-150_358` |
| `fy2024-q4` | 2024年12月期Q4 | `2_279_233` | `52_975` | `-162_442` |
| `fy2025-q1` | 2025年12月期Q1 | `562_704` | `-15_444` | `-73_471` |
| `fy2025-q2` | 2025年12月期Q2 | `1_159_073` | `-6_610` | `-124_435` |
| `fy2025-q3` | 2025年12月期Q3 | `1_787_635` | `1_346` | `-151_294` |
| `fy2025-q4` | 2025年12月期Q4 | `2_496_575` | `14_382` | `-177_886` |
| `fy2026-q1` | 2026年12月期Q1 | `643_583` | `30_394` | `-18_648` |
| `fy2026-q2` | 2026年12月期Q2 | `1_309_052` | `50_440` | `-10_941` |
| `fy2026-q3` | 2026年12月期Q3 | `2_006_118` | `89_924` | `-73_638` |

- 各 record の `source` は `label: "${fiscalYear}年12月期 第${quarter}四半期決算短信"`、`url: ${KESSAN_BASE_URL}${code}tanshin_J.pdf`、`retrievedAt: RETRIEVED_AT`、`docType: "決算短信"` とする。`code` は `24Q1`, `24Q2`, `24Q3`, `24Q4`, `25Q1`, `25Q2`, `25Q3`, `25Q4`, `26Q1`, `26Q2`, `26Q3`。
- `rakutenQuarterPeriodIds` は上記11件の配列。`rakutenQuarterlyConfig` は次を保持する。
  - `periodIds: rakutenQuarterPeriodIds`
  - `metricKeys: ["operatingRevenue", "operatingIncome", "netIncomeAttributableToOwners"]`
  - `metricLabels: { operatingRevenue: "売上収益", operatingIncome: "営業利益", netIncomeAttributableToOwners: "親会社の所有者に帰属する四半期利益" }`
  - `labelFor(periodId): "2024年12月期Q1"` 形式
  - `previousCumulativePeriodId(periodId)`: Q2 -> Q1、Q3 -> Q2、Q4 -> Q3、Q1 -> `null`（前年Q4は使わない）
  - `latestNote: "2026年12月期はQ3まで公表済み"`
  - `chart.yearGroups: [{ label: "2024", suffix: "年12月期", startIndex: 0, endIndex: 4 }, { label: "2025", ... startIndex: 4, endIndex: 8 }, { label: "2026", ... startIndex: 8, endIndex: 11 }]`
  - `chart.rangeLabel: "2024年12月期Q1〜2026年12月期Q3"`
- `rakutenQuarterlySeries` は `getQuarterlySeries(records, rakutenQuarterlyConfig)` で生成する。NTT の10期間・ラベル・注記はデフォルト設定のまま変えない。

- 累計CF値（百万円）と FCF builder 入力は次を保持する。`capitalExpenditures = 有形固定資産の取得 + 無形資産の取得`（正の支出額）、`FCF = 営業CF - capitalExpenditures`。

| id | 営業CF | 有形固定資産の取得 | 無形資産の取得 | capitalExpenditures | 累計投資CF | FCF（検算値） |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| `fy2024-q1` | `148_871` | `38_684` | `48_906` | `87_590` | `-185_974` | `61_281` |
| `fy2024-q2` | `665_677` | `59_507` | `91_091` | `150_598` | `-401_218` | `515_079` |
| `fy2024-q3` | `819_503` | `68_773` | `128_196` | `196_969` | `-766_953` | `622_534` |
| `fy2024-q4` | `1_190_882` | `83_952` | `159_285` | `243_237` | `-921_724` | `947_645` |
| `fy2025-q1` | `-737_720` | `21_500` | `33_362` | `54_862` | `-283_210` | `-792_582` |
| `fy2025-q2` | `-133_960` | `38_282` | `75_450` | `113_732` | `-454_975` | `-247_692` |
| `fy2025-q3` | `-81_241` | `51_067` | `105_973` | `157_040` | `-651_788` | `-238_281` |
| `fy2025-q4` | `424_093` | `65_669` | `140_299` | `205_968` | `-779_809` | `218_125` |
| `fy2026-q1` | `-487_063` | `26_923` | `44_226` | `71_149` | `-223_615` | `-558_212` |
| `fy2026-q2` | `-301_671` | `59_869` | `84_895` | `144_764` | `-82_825` | `-446_435` |
| `fy2026-q3` | `224_126` | `115_570` | `118_635` | `234_205` | `-283_973` | `-10_079` |

- `getRakutenFreeCashFlowSeries()` は `buildFcfSeries(rakutenFcfConfig)` で生成する。`label: "フリーキャッシュフロー"`、`unit: "百万円"`、出典は11件の短信で、`latestNote` と `chart` は楽天設定を使う。

### 2.3 新規: `lib/data/companies/rakuten-segments.ts`

- `rakutenSegmentKeys = ["internetService", "fintech", "mobile"]` の固定順。
- セグメント表示名は `インターネットサービス`, `フィンテック`, `モバイル`。`other` セグメントは作らない。
- 2期間の生データ（百万円、FY2025はAI費用配分の遡及修正後）:

| 期間 | セグメント | 売上収益 | セグメント損益 |
| --- | --- | ---: | ---: |
| `fy2025-q3` | インターネットサービス | `979_618` | `50_272` |
| `fy2025-q3` | フィンテック | `706_780` | `141_959` |
| `fy2025-q3` | モバイル | `341_537` | `-127_105` |
| `fy2026-q3` | インターネットサービス | `1_003_036` | `60_597` |
| `fy2026-q3` | フィンテック | `876_734` | `195_719` |
| `fy2026-q3` | モバイル | `392_958` | `-99_738` |

- `fy2026-q3` totals:
  - `revenue: 2_272_728`
  - `internalRevenueAdjustment: -266_610`
  - `consolidatedRevenue: 2_006_118`
  - `segmentProfit: 156_578`
  - `internalProfitAdjustment: -29_636`
  - `nonGaapOperatingIncome: 126_942`
  - `nonGaapAdjustments: -37_018`
  - `operatingIncome: 89_924`
- `fy2025-q3` totals:
  - `revenue: 2_027_935`
  - `internalRevenueAdjustment: -240_300`
  - `consolidatedRevenue: 1_787_635`
  - `segmentProfit: 65_126`
  - `internalProfitAdjustment: -6_774`
  - `nonGaapOperatingIncome: 58_352`
  - `nonGaapAdjustments: -57_006`
  - `operatingIncome: 1_346`
- 検証式:
  - `sum(segments.revenue) === revenue`
  - `revenue + internalRevenueAdjustment === consolidatedRevenue`
  - `sum(segments.operatingIncome) === segmentProfit`
  - `segmentProfit + internalProfitAdjustment === nonGaapOperatingIncome`
  - `nonGaapOperatingIncome + nonGaapAdjustments === operatingIncome`
- `rakutenSegmentComposition` は専用 schema で検証し、`rakutenSegmentCompositionView` を `SegmentCompositionView<string>` として生成する。
- view の表示設定:
  - `labels.revenue: "売上収益"`、`labels.profit: "セグメント損益"`
  - `labels.revenueTotal: "セグメント売上収益合計"`、`labels.profitTotal: "セグメント損益合計"`
  - `periodLabels`: `fy2025-q3` = `2025年12月期 第3四半期（累計）`、`fy2026-q3` = `2026年12月期 第3四半期（累計）`
  - `note`: 「楽天は外部顧客別のセグメント収益を開示していないため、売上収益はセグメント間の内部取引等を含む。利益は内部取引等とNon-GAAP調整の2段階で連結営業利益に照合する。」
  - 照合行は利益側に「内部取引等」「Non-GAAP営業利益」「Non-GAAP調整」「IFRS営業利益」をこの順で持つ。

### 2.4 既存データファイルの一般化

- `lib/data/quarterly.ts`
  - `QuarterPeriodId`, `quarterPeriodIds`, `quarterlyMetricKeys`, `QUARTERLY_METRIC_LABELS`, `previousCumulativePeriodId()` は NTT 契約として残す。
  - `QuarterlyConfig<PId extends string>`、`DerivedQuarterValue<PId>`, `QuarterlySeries<PId>` を追加し、既存型引数はデフォルト NTT にする。
  - `deriveQuarterlyValues(records, metricKey, config = nttQuarterlyConfig)`, `getQuarterlySeries(records, config = nttQuarterlyConfig)` に変更し、既存呼び出しの挙動を不変にする。
  - `ChartConfig` を追加する: `yearGroups`, `quarterLabels`, `latestNote`, `rangeLabel`, `labelSuffix`。`DEFAULT_NTT_CHART_CONFIG` は既存の10スロット・`2026年度はQ2まで公表済み` と同じ文字列。`RAKUTEN_CHART_CONFIG` は11スロット・`2026年12月期はQ3まで公表済み`。
  - 汎用 `FcfPoint<PId>`, `FcfSeries<PId>`, `buildFcfSeries(config)` もここに置く。NTT の `getFreeCashFlowSeries()` は同じ builder を NTT config で呼ぶだけにする。
- `lib/data/companies/ntt-quarterly.ts`
  - `FcfPoint`, `FcfSeries` を `lib/data/quarterly` から re-export し、既存 import を壊さない。
  - `getFreeCashFlowSeries()` の戻り値・ラベル・注記・10件の値は現状どおり。
- `lib/data/segment-composition.ts`
  - NTT 用の `SegmentKey`, `segmentKeys`, `segmentEntrySchema`, `segmentCompositionPeriodSchema`, `segmentCompositionSchema`, `nttSegmentCompositionView` の export と検証を維持する。
  - 汎用 `createSegmentEntrySchema(keys)`, `createSegmentCompositionSchema(config)`, `SegmentCompositionView<K extends string = SegmentKey>` を追加する。
  - view には任意の `display` と `reconciliations` を追加し、未指定なら既存 NTT 文言・1段照合を使う。楽天は2段照合と独自ラベルを明示する。
  - `SignedSegmentStack` は汎用 key を受け取れるようにするが、正負のゼロ基準 Stack 表現は維持する。
- `lib/data/presentation-comparison.ts`
  - `createPresentationComparisonSchema(retrievedAt)` を追加し、NTT は `z.literal("2026-11-26")`、楽天は `z.literal("2026-11-29")` を生成する。
  - 既存 `presentationComparisonSchema`, `presentationComparison`, `SourceRef`, `ComparisonViewpoint`, `PresentationComparison` は NTT の literal 型を維持する。
  - 型は `TSource extends string = "2026-11-26"` の総称に広げ、component 用に `AnyPresentationComparison = PresentationComparison<string>` を追加する。
  - `structuredStatement()` は総称 entry を受け取れるようにし、連結結果は不変。
  - `PRESENTATION_COMPARISON_SOURCE_URLS` は NTT のまま残し、`RAKUTEN_PRESENTATION_COMPARISON_SOURCE_URLS` を別途追加する。
- 新規 `lib/data/companies/company-registry.ts`
  - `CompanyPageEntry` 型と `companyPageEntries` を定義する。各 entry は `slug`, `company`, `period`, `summary`, `presentation`, `comparison`, `earnings: { quarterlySeries, fcfSeries, segmentComposition, description }` を持つ。
  - `description` は `{ periodRange: string; latestNote: string }` とし、NTT には既存の2文をそのまま入れる。楽天は「主要4指標の2024年12月期Q1〜2026年12月期Q3までの四半期単独値と、2025年12月期第3四半期と2026年12月期第3四半期のセグメント構成前年同期比比較を表示しています。」と「2026年12月期はQ3まで公表済みです。」を入れる。
  - 出典一覧は各 entry の series/data から組み立て、`SourceList` の URL 重複排除に任せる。NTT 出典が楽天ページへ混ざらないようにする。

### 2.5 楽天の見解セクション用データ

- 比較対象:
  - 通常の前期: `2026年12月期 第2四半期`、PPT `26Q2PPT_J.pdf`、transcript `26Q2transcript_J.pdf`
  - 当期: `2026年12月期 第3四半期`、PPT `26Q3PPT_J.pdf`、transcript `26Q3transcript_J.pdf`
  - 今後の予想スタンスの前期側: `前々期・2025年12月期通期決算`、PPT `25Q4PPT_J.pdf`、transcript `25Q4transcript_J.pdf`
- `note`（今後の予想スタンスの前期側のみ）: 「2026年12月期第2四半期の資料には通期業績予想の記載がないため、前々期（2025年12月期通期決算）の資料を用いた。」ただし最終文面は PDF 確認後に確定する。
- 3観点は NTT と同じ id/label を使う: `stanceOnResults` / `futureOutlook` / `topics`、`決算に対する会社スタンス` / `今後の予想スタンス` / `注目トピック`。
- 各 entry は `statement` を完全文で保持し、`lead` / `blocks` を `structuredStatement(entry) === entry.statement` になるよう分解する。`visualStatement` は必要な場合のみ追加し、加筆前本文を保持する。

## 3. コンポーネント一般化の方針

- `components/earnings-summary/earnings-summary.tsx`
  - props を `{ summary, quarterlySeries, fcfSeries, segmentComposition, description }` にする。
  - `nttQuarterlySeries`, `getFreeCashFlowSeries()`, `nttSegmentCompositionView` の直接 import をやめる。
  - NTT entry は既存オブジェクトをそのまま渡し、見出し・説明文・チャート順・出典順を完全に維持する。
  - 楽天 entry は楽天の series/view/description を渡す。`summary.period.label` は既存の `(累計)` 付与ロジックを使う。
- `components/metric-chart/quarterly-chart.tsx`
  - props を `QuarterlySeries<string>` に広げる。
  - `SLOT_WIDTH`, `YEAR_GROUPS`, `QUARTER_LABELS`, `latestNote`, `rangeLabel` を `series.chart` 由来にする。NTT default は既存と同じ値。
  - SVG `<title>`, `<desc>`, `figcaption`, hidden table caption の固定文字列 `2024年度Q1〜2026年度Q2` / `2026年度はQ2まで公表済み` を config に置き換える。
  - 11点の楽天でもラベルが重ならないようスロット幅を点数的に計算する。NTT の見た目・色・並びは不変。
- `components/metric-chart/fcf-chart.tsx`
  - import を `lib/data/quarterly` の `FcfSeries<string>` に変更する（ntt-quarterly からも re-export する）。
  - 年グループ・四半期ラベル・最新期注記・hidden table caption を `series.chart` 由来にする。
  - 棒の色、凡例、キャプション文言、FCF定義の説明は既存を維持する。「楽天は有形+無形を合算して設備投資とする」旨は series.note で示す。
- `components/metric-chart/segment-band-chart.tsx`
  - props は `SegmentCompositionView<string>` を受け取る。
  - `formatPeriodParts()` を `第[1-4]四半期` と `2026年12月期` に合致させる。NTT の `2025年度 第2四半期（中間期累計）` の分割結果は不変。
  - 指標ラベル、合計ラベル、照合行、注記を view.display/reconciliations から描画する。NTT は未指定時に既存文字列を使う。
  - モバイルの負値は既存のゼロ基準 signed stack をそのまま使い、100%化や絶対値化をしない。新規グラフ種別は追加しない。
  - 隠しテーブルには各セグメント値と前年差に加え、楽天の2段照合行を表示する。
- `components/presentation-comparison/presentation-comparison.tsx`
  - props を `AnyPresentationComparison` に広げ、検証は `z.union([presentationComparisonSchema, rakutenPresentationComparisonSchema])` を使う。
  - 表示構造、見出し、出典グループ化、強調スタイルは変更しない。3観点・前期/当期/前々期の固定的な見出しも維持する。
- `app/companies/[slug]/page.tsx`
  - `companyPageEntries` から entry を引く。`generateStaticParams()` は `["ntt", "rakuten"]` を返す。
  - `EarningsSummaryView` に entry.earnings を渡し、`PresentationComparison` に `comparison={entry.comparison}` と `presentation={entry.presentation}` を渡す。
  - `generateMetadata()` は楽天の会社名・証券コード・`2026年12月期` を含む説明を返す。NTT の metadata は不変。
- `app/page.tsx`
  - `companies` に `rakutenCompany`, `rakutenPeriod` を追加する。NTT のカードは先頭・同一文言のまま。

## 4. セグメント帯グラフの楽天対応

- 既存の `signedSegmentStack` と `SignedBand` を再利用し、売上収益パネルとセグメント損益パネルの2段構成を維持する。
- 楽天の売上収益パネル:
  - 3セグメントのみ、`外部顧客合計` ではなく `セグメント売上収益合計` を表示。
  - 内部取引等 `-266,610` を明示し、`2,272,728 + (-266,610) = 2,006,118` を照合行と注記で示す。
- 楽天のセグメント損益パネル:
  - `60,597 + 195,719 + (-99,738) = 156,578` をゼロ基準の signed stack で表示。モバイルは負側に描画。
  - `156,578 + (-29,636) = 126,942`（Non-GAAP営業利益）
  - `126,942 + (-37,018) = 89,924`（IFRS営業利益）
  - 2段目の照合を details 内と hidden table tfoot の両方に表示する。
- 配色:
  - NTT 既存4色の CSS クラスと swatch は一切変更しない。
  - 楽天用に `segmentInternetService`, `segmentFintech`, `segmentMobile` のクラスと swatch を同じ stylesheet に追加する。3色は互いに識別しやすく、既存の配色系統・コントラスト・forced-colors の考え方を踏襲する。
  - 新規の装飾・アニメーション・レイアウト変更は行わない。

## 5. 見解セクションの会社別化と楽天の出典構成

- 比較データは会社ごとに独立させ、page registry で選択する。NTT は `presentationComparison`、楽天は `rakutenPresentationComparison`。
- `PresentationComparison` コンポーネントは会社名を知らず、渡された comparison と presentation を描画する。
- 出典は各 entry の `source` / `additionalSources` に保持し、コンポーネント内で URL 重複排除して表示する。
- 楽天の追加出典は PPT と transcript の両方を使う。`docType` は presentation schema 側では使わないが、グローバル `SourceRef` では `決算説明資料` / `その他` を適切に設定する。
- 楽天の見解本文は `.tmp/rakuten/` の PPT/transcript だけを根拠に作成する。NTT の文面や数値を流用しない。
- `visualStatement` は `statement` の加筆前版として保持し、component の `getVisualStatement()` と `getCallout()` の挙動は変えない。

## 6. `openspec/specs/irinfo/spec.md` への追記方針

- `Data Sources`
  - 楽天の会社情報、11期間の短信URLパターン、取得日 `2026-11-29`、単位「百万円」を追記。
  - PL/CF/セグメント/財政状態の数値表を現行データとして追記。
  - 見解用 PPT/transcript の6URLを目的別に追記。
- `Data Flow`
  - `companyPageEntries` が page/registry を起点になり、`summary` + `earnings` + `comparison` を components へ渡す flow に更新。
  - NTT wrapper と楽天 builder の両方が同じ generic helper を使うことを明記。
- `Component Tree`
  - `/companies/rakuten` と `lib/data/companies/rakuten*.ts`, `company-registry.ts` を追加。
  - `EarningsSummaryView`, `QuarterlyChart`, `FcfChart`, `SegmentBandChart`, `PresentationComparison` の props が会社非依存になったことを反映。
- `Requirements`
  - `WHEN /companies/rakuten を開く THEN 2026年12月期 第3四半期（累計）の概要と楽天の出典のみが表示される`。
  - `WHEN 四半期値を導出する THEN 累計差から単独値を算出し、11期間のラベルと最新期注記が楽天表記になる`。
  - `WHEN FCFを算出する THEN 営業CFから有形+無形の設備投資を差し引き、累計投資CFを保持する`。
  - `WHEN セグメント構成を描画する THEN 3セグメント、負のモバイル損益、2段照合、楽天用ラベルと注記が表示される`。
  - `WHEN 見解セクションを描画する THEN 楽天の3観点6記述とPPT/transcript出典が表示され、NTT出典は混ざらない`。
  - `WHEN /companies/ntt を開く THEN 既存の文言・数値・出典・型契約が変わらない`。
- `openspec/config.yaml` の `rules.spec` に従い、各要件に WHEN/THEN シナリオを必ず添える。

## 7. TDD テストリスト

- 実装前にテストを書き、各ケースを Red -> Green -> Refactor の順で進める。1回の Red で追加するテストは1ケースに限定する。
- `tests/unit/rakuten-data.test.ts`
  - `rakutenCompany.slug/ticker/updatedAt` が `rakuten` / `4755` / `2026-11-29`。
  - `rakutenPeriod.label` が `2026年12月期 第3四半期（累計）` で `2026年度` を含まない。
  - summary metrics の主要値、単位、source URL、取得日。
  - presentation の `documentUrl` と `publishedAt` が実データから取得した値。
- `tests/unit/rakuten-quarterly-data.test.ts`
  - 11期間、固定順、ラベル形式、URLコード対応。
  - Q1は累計値をそのまま、`Q2`/`Q3` は累計差で単独値を算出。
  - 11件の sources が URL で一意で、すべて `corp.rakuten.co.jp` の短信 URL。
  - `fy2026-q3` の単独売上収益 `697_066`、営業利益 `39_484`、親会社所有者帰属利益 `-62_697`。
- `tests/unit/rakuten-fcf.test.ts`
  - 11点、固定順、各 `capitalExpenditures` が有形+無形。
  - 各 `value` が `operatingCashFlow - capitalExpenditures`。
  - `investingCashFlow` が検証済み累計投資CFと一致。
  - `latestNote` が `2026年12月期はQ3まで公表済み`。
- `tests/unit/rakuten-segment-composition.test.ts`
  - セグメント key 順、ラベル、3件のみ、`other` なし。
  - 5つの照合式が FY2026/FY2025 の両方で成り立つ。
  - モバイル利益が負値で、`signedSegmentStack` が負側に入る。
  - view の指標ラベル、2段照合行、注記、期間ラベル。
- `tests/unit/rakuten-presentation-comparison-data.test.ts`
  - 3観点の id/label/順序が NTT と同じ。
  - 6記述すべての取得日が `2026-11-29`。
  - 通常の前期が `26Q2`、当期が `26Q3`、予想の前期側が `25Q4`。
  - `structuredStatement(entry) === entry.statement` が6件すべてで成立。
  - 出典URLに `group.ntt` が含まれない。
- `tests/unit/quarterly-values.test.ts`
  - 既存 NTT ケースが不変。
  - 楽天 config で11点、期間ラベル、latestNote、chart range が生成される。
- `tests/unit/segment-composition.test.ts`
  - 既存 NTT schema が不変。
  - 楽天 schema が2段照合を検証し、不正な合計を拒否する。
- `tests/unit/company-registry.test.ts`
  - `companyPageEntries` が `ntt`, `rakuten` の2件。
  - 各 entry の `comparison` が正規化され、NTT/Rakuten で出典が交差しない。
- `tests/components/company-page.test.tsx`
  - NTT の既存期待値が不変。
  - 楽天ページに `楽天グループ株式会社`, `4755`, `2026年12月期`, `売上収益`, `フリーキャッシュフロー`, `モバイル`, `前期と当期の見解`, `出典` が表示される。
  - 楽天ページに `NTT株式会社`, `9432`, `2026年度 第2四半期`, `group.ntt` が表示されない。
- `tests/components/earnings-summary.test.tsx`
  - NTT props で既存説明文とチャートが不変。
  - 楽天 props で説明文、11点チャート、2段照合、出典が表示される。
- `tests/components/quarterly-chart.test.tsx`
  - 既存 NTT の10スロット・注記・hidden table caption が不変。
  - 楽天 config で11スロット、`2026年12月期はQ3まで公表済み`、楽天 range caption が表示される。
- `tests/components/fcf-chart.test.tsx`
  - 既存 NTT の10点在表示が不変。
  - 楽天 series で11点、楽天 latestNote、楽天 range caption が表示される。
- `tests/components/segment-band-chart.test.tsx`
  - 既存 NTT の `営業収益` / `営業利益` / 消去・調整文が不変。
  - 楽天 view で `売上収益` / `セグメント損益`、`内部取引等`、`Non-GAAP調整`、`-99,738`（負モバイル）、楽天注記が表示される。
- `tests/types/rakuten-types.ts`
  - `@ts-expect-error` で NTT 期間 id `"fy2026-q3"` を `QuarterPeriodId` に代入できないことを確認。
  - `@ts-expect-error` で楽天 comparison source の取得日を `"2026-11-26"` にできないことを確認。
  - `@ts-expect-error` で観点数2/4、未知 segment key を拒否。
- 検証は実装者がテストを書いた後、Orchestrator が `npm test`, `npm run typecheck`, `npm run build` を実行してゲートとする。

## 8. 実装手順の分割

- Step 1: `lib/data/quarterly.ts` に generic config / Fcf builder / chart config を追加し、NTT wrapper を再接続する。NTT の既存テストを通す。
- Step 2: `lib/data/companies/rakuten.ts` と `rakuten-quarterly.ts` を追加する。PL/CF/出典データのみ、UI変更なし。
- Step 3: `lib/data/segment-composition.ts` に generic schema/view を追加し、NTT export を維持したまま factory テストを通す。
- Step 4: `lib/data/companies/rakuten-segments.ts` を追加する。3セグメント、負値、2段照合のみ。
- Step 5: `lib/data/presentation-comparison.ts` に schema factory と楽天 source URL を追加する。NTT 型テストを維持する。
- Step 6: `lib/data/companies/rakuten-presentation-comparison.ts` を追加し、PPT/transcript から確定した見解本文と出典を入れる。
- Step 7: `lib/data/companies/company-registry.ts` を追加し、`app/companies/[slug]/page.tsx` と `app/page.tsx` を registry 接続に置き換える。
- Step 8: `earnings-summary.tsx`, `quarterly-chart.tsx`, `fcf-chart.tsx`, `segment-band-chart.tsx` を props 駆動化する。NTT 回帰テストを先に通す。
- Step 9: `presentation-comparison.tsx` を comparison props 駆動化する。NTT 回帰テストを先に通す。
- Step 10: 楽天用テストを追加し、Red -> Green -> Refactor で仕上げる。
- Step 11: `openspec/specs/irinfo/spec.md` を更新し、仕様差分と実装差分を照合する。
- Step 12: Orchestrator が検証ゲートを実行し、差分確認後に報告する。
- 各 Step は1つの関心事だけを持つ。データ追加と UI 変更、テスト実装とテスト実行を同じ委譲に混ぜない。

## 9. リスクと未確定事項

- 楽天は12月決算。`FY2026` を `2026年度` と書くと3月期と誤読されるため、全ページで公式の `2026年12月期` を使う。共通見出しを変えず、ラベル層だけで吸収する。
- 楽天は外部顧客別セグメント収益を開示していない。セグメント売上収益には内部取引等が含まれることを注記し、`外部顧客合計` という NTT 専用ラベルを使わない。
- モバイルのセグメント損益は負値。絶対値化・100%正規化すると誤表現になるため、既存 signed stack を維持する。
- 楽天の利益照合は2段（内部取引等 → Non-GAAP営業利益 → Non-GAAP調整 → IFRS営業利益）。NTT の1段照合ロジックを流用しない。
- 楽天の設備投資は有形固定資産取得と無形資産取得の合計。片方だけを使うと FCF が誤る。
- 四半期チャートと FCF チャートは現在10点・`2026年度Q2` をハードコードしている。11点・`2026年12月期Q3` への general 化漏れがあると表示崩れ or 誤注記になる。
- `presentation-comparison.ts` の取得日 literal と `SourceRef` 型は NTT 回帰テストが依存している。`isoDateSchema` へ単純に広げると `@ts-expect-error` テストが壊れるため、factory + generic default で維持する。
- 見解用 `publishedAt` と最終文面は PDF 確認待ち。未確定の値を推測して入れない。
- 短信 URL はローカル資料のパターン `${code}tanshin_J.pdf` に依存する。実装時に `.tmp/rakuten/results*.html` と突き合わせ、存在しない URL を作らない。
- 仕様書更新が遅れると Data Sources / Data Flow / Component Tree / Requirements が実装と乖離する。Step 11 を必須にする。
- 既存 `172 tests` が基準。新規テスト追加で総数は増えるが、既存ケースの期待値変更は回帰扱いとして禁止する。

## 10. 検証時の訂正（アシスタント記入 2026-11-29）

- §2.2 の FY2024 Q3「無形資産の取得」は計画の `128_196` が誤り。24Q3短信のCF計算書では `128_229`（当期列）。これに伴い同期間の capitalExpenditures は `197_002`、累計FCFは `622_501` が正値。テストは短信の正値で固定する。
- 計画作成は deepseek が2回とも応答停止したため、モデル優先順位に従い big-pickle が作成した（ユーザー報告済みの扱いとする）。

## 11. 資料確認に基づく計画修正（アシスタント記入 2026-11-29）

- §2.1 の指標: 26Q3短信が対前年増減率を開示するのは売上収益（+12.2%）のみで、営業利益・税引前・親会社帰属四半期利益はいずれも「－」。また earningsSummarySchema の refine は previousValue がある指標に数値の yoyPercent を必須とする。よって previousValue と yoyPercent を持つのは売上収益のみとし、営業利益・税引前四半期利益・親会社帰属四半期利益は value のみとする。
- §2.5 の予想スタンス前期側: 26Q2決算説明会で「税引前利益・四半期利益の2026年12月期通期黒字化を目指す」新ガイダンスが実際に示された（26Q2 transcript、加賀CFO発言。親会社帰属利益の黒字化は来期の目標と位置づけ）。したがって予想スタンスの前期側は前々期（25Q4）ではなく前期（26Q2）を用いる。note は「楽天グループは連結業績予想の定量ガイダンスを開示していないため、2026年12月期第2四半期決算説明会で示された税引前利益・四半期利益の通期黒字化ガイダンスを用いた。」とする。25Q4の資料は比較セクションでは使わない。
