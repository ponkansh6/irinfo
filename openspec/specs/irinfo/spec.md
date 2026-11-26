# irinfo 仕様

企業ページは、主要3指標の2024年度・2025年度・2026年度の各中間期を並べた棒グラフと決算プレゼンテーションのみを表示する。

## Data Sources

- `lib/data/companies/ntt.ts`: 企業情報、期間、指標値、決算短信の出典、決算プレゼンテーション。取得日は `2026-11-26`。
- グラフ対象の3指標（単位はいずれも百万円）:
  - `operatingRevenue`（営業収益）: 2024年度 6,590,625 / 2025年度 6,772,713 / 2026年度 7,362,154。
  - `operatingIncome`（営業利益）: 2024年度 920,255 / 2025年度 945,029 / 2026年度 830,073。
  - `netIncomeAttributableToOwners`（当社に帰属する中間利益）: 2024年度 554,792 / 2025年度 595,651 / 2026年度 500,193。
- 2024年度中間期の3値は `nttFy2024InterimData` に保持する。出典は「2025年度 第2四半期（中間期）決算短信〔IFRS〕（連結）」（2025-11-04 開示）、URLは `https://group.ntt/jp/ir/library/results/2025/pdf/fy2025q2kessan1104.pdf`、取得日は `2026-11-26`、転記元は要約中間連結損益計算書の「前中間連結会計期間（2024年4月1日から2024年9月30日まで）」欄とする。逆算・推測・別資料からの補完は行わない。
- 2025年度・2026年度の値は既存データから変更しない。前年比は決算短信の記載値をそのまま保持し、再計算しない。
- グラフ化しない指標（税引前中間利益、EPS、総資産、株主資本、株主資本比率）はデータに残すが表示しない。
- 通期業績予想・配当（Guidance）のデータとスキーマは廃止した。

## Data Flow

1. `lib/data/companies/ntt.ts` の実数値・出典を `lib/data/schema.ts` の Zod スキーマで検証する。`earningsSummarySchema` は前年同期値を持つ指標に前年比を必須化する。
2. `getComparisonMetrics(summary)` が対象3キーを固定順で取り出し、必須値が欠けていれば throw する。
3. `getComparisonSeries(summary, history)` が `ComparisonMetric` と `nttFy2024InterimData` から `2024 → 2025 → 2026` の3点を持つ `ComparisonSeries` を生成する。年度欠損・`NaN`・単位欠落・出典不正には途中結果を返さず fail fast する。
4. `app/companies/[slug]/page.tsx` は `summary` と `presentation` のみを保持し、SSG でページを生成する。
5. `EarningsSummaryView` → `MetricChart` ×3 + `SourceCitation`、`PresentationList` の順に描画する。新しいクライアント JS や外部ライブラリは追加しない。
6. y軸の step と上限は最大値から算出する。step は `1 / 2 / 2.5 / 5 × 10^n` の nice step、上限は `ceil(max / step) * step` とする。棒の高さは `value / upperBound` で3本共通の尺度を使う。

## Component Tree

```text
CompanyPage
├── EarningsSummaryView
│   ├── MetricChart ×3（figure / h3 / role=img の inline SVG / figcaption / 視覚的に隠した table）
│   └── SourceCitation ×1
└── PresentationList（変更なし）
```

## Requirements

### R1: ページ構成

WHEN 企業ページを表示すると、THEN h2 は「決算概要」と「決算プレゼンテーション」の2つだけになる。
WHEN 企業ページを表示すると、THEN 「通期業績予想」「配当」という文字列も旧来の比較表も存在しない。
WHEN 企業ページを表示すると、THEN 決算プレゼンテーションの見出し・要点・PDFリンクが従来どおり表示される。

### R2: 時系列データの検証

WHEN `financialMetricSchema` に有限数の `previousValue` を持つ指標を渡すと、THEN その値を保持して受け付ける。
WHEN 前年同期値がある指標の `yoyPercent` が null な決算概要を検証すると、THEN `earningsSummarySchema` は拒否する。
WHEN 対象3キーのいずれかで前年同期値や当期値が欠落していると、THEN `getComparisonMetrics` は throw する。
WHEN `getComparisonSeries` に2024年度値・出典・単位が揃ったデータを渡すと、THEN 2024年度→2025年度→2026年度の3点を固定順で返す。
WHEN 2024年度値が `NaN`、年度欠損、単位欠落、または出典不正の場合、THEN `getComparisonSeries` は途中結果を返さず throw する。
WHEN 型付きコードから `ComparisonPoint.year` に 2027 を代入すると、THEN 型チェックが失敗する。

### R3: グラフ描画

WHEN 決算概要を表示すると、THEN 営業収益・営業利益・当社に帰属する中間利益の3指標がこの順で h3 として表示される。
WHEN `MetricChart` を描画すると、THEN 3本の rect が年度順に等間隔で並び、各棒の直下に年度ラベルが表示される。
WHEN 各グラフを描画すると、THEN 3本の棒は同じ上限で値に比例した高さになり、最大値が変わっても正規化されない。
WHEN 各グラフを描画すると、THEN 旧「前年同期／当期／前年同期比」の数値リスト（`dl`）と前年比は DOM に存在しない。
WHEN 各グラフを描画すると、THEN 0を含む4〜6本の目盛りが等間隔で表示され、上限は最大値以上になる。
WHEN 目盛りを描画すると、THEN 目盛り数値は桁区切りで表示され、各目盛りにグリッド線が1本引き、0のベースラインのみ区別できる。
WHEN グラフを描画すると、THEN y軸上部とキャプションに「（百万円）」の単位が表示される。
WHEN グラフを描画すると、THEN キャプションに2024年度の出典名・URLリンク・取得日 `2026-11-26`・「前年同期欄から転記」が表示される。
WHEN グラフ対象外の指標を含む決算概要を表示すると、THEN その指標の数値はページ上に表示されない。

### R4: アクセシビリティとレイアウト

WHEN SVG を描画すると、THEN `role="img"` と `<title>` / `<desc>` が付き、`desc` に3年度分の値・単位・2024年度の出典URLと取得日が含まれる。
WHEN グラフを描画すると、THEN 視覚的に隠した table に3年度分の行と値・単位・出典が含まれ、年度は色だけではなくラベルでも示される。
WHEN 390px 幅で表示すると、THEN グラフは1列のまま折り返し、年度ラベルと目盛りが重ならない。
WHEN `forced-colors: active` の場合、THEN 3本の棒は塗り・ストローク・破線によって区別できる。
WHEN `prefers-reduced-motion: reduce` の場合、THEN 追加したアニメーションは無効化される。
