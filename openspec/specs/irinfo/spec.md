# irinfo 仕様

企業ページは、主要3指標の前年同期 vs 当期の棒グラフと決算プレゼンテーションのみを表示する。

## Data Sources

- `lib/data/companies/ntt.ts`: 企業情報、期間、指標値（当期値・前年同期値・前年比）、決算短信の出典、決算プレゼンテーション。取得日は `2026-11-26`。
- グラフ対象の3指標: `operatingRevenue`（営業収益 7,362,154 / 前年 6,772,713 / +8.7%）、`operatingIncome`（営業利益 830,073 / 前年 945,029 / -12.2%）、`netIncomeAttributableToOwners`（当社に帰属する中間利益 500,193 / 前年 595,651 / -16.0%）。単位は百万円。
- 前年比は決算短信の記載値をそのまま保持し、値から再計算しない。出典 URL と取得日は全指標で `nttKessanSource` に統一する。
- グラフ化しない指標（税引前中間利益、EPS、総資産、株主資本、株主資本比率）はデータに残すが表示しない。
- 通期業績予想・配当（Guidance）のデータとスキーマは廃止した。

## Data Flow

1. `lib/data/companies/ntt.ts` の実数値・出典を `lib/data/schema.ts` の Zod スキーマで検証する。`earningsSummarySchema` は前年同期値を持つ指標に前年比を必須化する。
2. `getComparisonMetrics(summary)` が対象3キーを固定順で取り出し、必須値が欠けていれば throw する。戻り値は `ComparisonMetric`（値・前年同期値・前年比が非 null）とする。
3. `app/companies/[slug]/page.tsx` は `summary` と `presentation` のみを保持し、SSG でページを生成する。
4. `EarningsSummaryView` → `MetricChart` ×3 + `SourceCitation`、`PresentationList` の順に描画する。新しいクライアント JS や外部ライブラリは追加しない。

## Component Tree

```text
CompanyPage
├── EarningsSummaryView
│   ├── MetricChart ×3（figure / h3 / inline SVG / dl）
│   └── SourceCitation ×1
└── PresentationList（変更なし）
```

## Requirements

### R1: ページ構成

WHEN 企業ページを表示すると、THEN h2 は「決算概要」と「決算プレゼンテーション」の2つだけになる。
WHEN 企業ページを表示すると、THEN 「通期業績予想」「配当」という文字列も `<table>` も存在しない。
WHEN 企業ページを表示すると、THEN 決算プレゼンテーションの見出し・要点・PDFリンクが従来どおり表示される。

### R2: 前年同期値の検証

WHEN `financialMetricSchema` に有限数の `previousValue` を持つ指標を渡すと、THEN その値を保持して受け付ける。
WHEN `previousValue` が null または未指定の指標を渡すと、THEN グラフ非対象の指標として受け付ける。
WHEN `previousValue` が文字列または NaN の指標を渡すと、THEN スキーマは拒否する。
WHEN 前年同期値がある指標の `yoyPercent` が null な決算概要を検証すると、THEN `earningsSummarySchema` は拒否する。
WHEN 対象3キーのいずれかで前年同期値や当期値が欠落していると、THEN `getComparisonMetrics` は throw する。
WHEN 型付きコードから `ComparisonMetric` の `previousValue` を除去したり文字列を代入したりすると、THEN 型チェックが失敗する。

### R3: グラフ描画

WHEN 決算概要を表示すると、THEN 営業収益・営業利益・当社に帰属する中間利益の3指標がこの順で h3 として表示される。
WHEN `MetricChart` を描画すると、THEN 指標名が h3 になり、SVG は `aria-hidden="true"` で rect が2本だけ描画され、SVG 内にテキストは置かれない。
WHEN 各グラフを描画すると、THEN HTML テキストとして「前年同期」「当期」のラベル、前年同期値・当期値・前年同期比が読み上げ可能に置かれる。
WHEN 当期値が前年同期値より大きい／小さい／等しい場合、THEN `getBarHeights` は 0 起点の独立尺度でそれぞれ当期が高い／前年が高い／同値な棒高を返す。両値が 0 でも失敗しない。
WHEN グラフ対象外の指標を含む決算概要を表示すると、THEN その指標の数値はページ上に表示されない。

### R4: 出典とレイアウト

WHEN 決算概要を表示すると、THEN `SourceCitation` はセクション末尾に1回だけ表示され、決算短信 URL と取得日 `2026-11-26` が確認できる。
WHEN 390px 幅で表示すると、THEN グラフは1列のまま折り返し、横スクロールは発生しない。
WHEN `forced-colors: active` の場合、THEN 2本の棒はストロークによって区別できる。
