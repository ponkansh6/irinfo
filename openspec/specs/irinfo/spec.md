# irinfo 仕様

企業ページは、主要4指標の2024年度Q1〜2026年度Q2までの四半期単独値を並べた決算概要と、前期と当期の決算プレゼンテーション比較セクションを表示する。旧「決算プレゼンテーション」節は廃止され、比較セクション末尾の「参考資料」アコーディオンへ統合された。単独値は公式決算短信の累計値から差し引きで算出し、累計値と出典をデータとして保持する。

## Data Sources
- 比較データの決算スタンス前期/当期と予想スタンス前期側/当期は主出典に加え `additionalSources` を1件持つ。決算スタンス前期は 2026年度第1四半期決算について(社長記者会見)（https://group.ntt/jp/corporate/press_conference/2026/08/260806.html）、決算スタンス当期と予想スタンス当期は 2026年度第2四半期決算について(社長記者会見)（https://group.ntt/jp/corporate/press_conference/2026/11/261104.html）、予想スタンス前期側は 2025年度決算について(社長記者会見)（https://group.ntt/jp/corporate/press_conference/2026/05/260508.html）を追加出典とし、取得日は 2026-11-26。注目トピックには追加出典を付与しない。
- `lib/data/presentation-comparison.ts`: 3観点×前期/当期の比較データと Zod スキーマ。各記述は確定稿の全文 `statement` に加え、`lead` と `blocks`（`label` / `paragraphs` / `items`）に分割した構造化本文を持つ。segment は `text` と任意の `emphasis`（`metric` / `turn`）からなる。当期の決算・予想スタンスは加筆後の全文を `statement` に持ち、加筆前の全文を `visualStatement` に保持する。`structuredStatement()` が `lead` → `blocks` の `paragraphs` / `items` の順に連結した本文は `statement` と完全一致し、不一致なら Zod 検証が失敗する。前期=2026年度第1四半期（https://group.ntt/jp/ir/library/presentation/2026/260806.pdf）、当期=2026年度第2四半期（https://group.ntt/jp/ir/library/presentation/2026/261104.pdf）、今後の予想スタンスの前期側=前々期・2025年度通期決算（https://group.ntt/jp/ir/library/presentation/2025/260508.pdf）。取得日はすべて 2026-11-26。

- `lib/data/companies/ntt.ts`: 企業情報、決算概要の期間・出典、決算プレゼンテーション。取得日は `2026-11-26`。
- `lib/data/companies/ntt-quarterly.ts`: 10累計期間×3指標の累計値、出典、そこから導出した `nttQuarterlySeries`。取得日はすべて `2026-11-26`。
- `lib/data/quarterly.ts`: `cumulativeRecordSchema`、`deriveQuarterlyValues`、`getQuarterlySeries`。累計値と単独値の型・算出を定義する。
- `tests/fixtures/quarterly.ts`: 転記値・出典・期待単独値の単一フィクスチャ。計算テストと描画テストが共通参照する。
- 対象4指標（単位はいずれも百万円）: `operatingRevenue`（営業収益）、`operatingIncome`（営業利益）、`netIncomeAttributableToOwners`（当社に帰属する四半期利益）、`freeCashFlow`（フリーキャッシュフロー）。
- 累計値（単位: 百万円、営業収益 / 営業利益 / 当社帰属利益、出典は当該期の決算短信）:

| 累計期間 | 営業収益 | 営業利益 | 当社帰属利益 | 出典 URL |
|---|---:|---:|---:|---|
| 2024年度Q1 | 3,240,023 | 435,817 | 274,136 | `https://group.ntt/jp/ir/library/results/2024/pdf/fy2024q1kessan0807.pdf` |
| 2024年度Q2（中間期） | 6,590,625 | 920,255 | 554,792 | `https://group.ntt/jp/ir/library/results/2025/pdf/fy2025q2kessan1104.pdf` |
| 2024年度Q3 | 10,049,724 | 1,399,233 | 850,691 | `https://group.ntt/jp/ir/library/results/2024/pdf/fy2024q3kessan0207.pdf` |
| 2024年度通期 | 13,704,727 | 1,649,571 | 1,000,016 | `https://group.ntt/jp/ir/library/results/2024/pdf/fy2024q4kessan0509.pdf` |
| 2025年度Q1 | 3,262,039 | 405,193 | 259,714 | `https://group.ntt/jp/ir/library/results/2025/pdf/fy2025q1kessan0806.pdf` |
| 2025年度Q2（中間期） | 6,772,713 | 945,029 | 595,651 | `https://group.ntt/jp/ir/library/results/2026/pdf/fy2026q2kessan1104.pdf` |
| 2025年度Q3 | 10,421,038 | 1,457,145 | 926,060 | `https://group.ntt/jp/ir/library/results/2025/pdf/fy2025q3kessan0205.pdf` |
| 2025年度通期 | 14,409,121 | 1,706,221 | 1,037,032 | `https://group.ntt/jp/ir/library/results/2025/pdf/fy2025q4kessan0508.pdf` |
| 2026年度Q1 | 3,617,707 | 425,149 | 274,830 | `https://group.ntt/jp/ir/library/results/2026/pdf/fy2026q1kessan0806.pdf` |
| 2026年度Q2（中間期） | 7,362,154 | 830,073 | 500,193 | `https://group.ntt/jp/ir/library/results/2026/pdf/fy2026q2kessan1104.pdf` |

- 数値はNTT公式IRライブラリの各決算短信から転記し、逆算・推測・別資料からの補完は行わない。単位はすべて `百万円`、取得日はすべて `2026-11-26`。
- 2026年度Q3/Q4は未公表のため、データ・型・描画対象に含めない。`null` / `0` / 推計値で埋めない。
- グラフ化しない指標（税引前中間利益、EPS、総資産、株主資本、株主資本比率）は `ntt.ts` に残すが表示しない。通期業績予想・配当（Guidance）のデータとスキーマは廃止した。

## Data Flow
- 比較セクションは `presentationComparison` と `presentation` を `PresentationComparison` に渡して描画し、描画時に Zod スキーマで検証して不正データは fail-fast する。描画は `statement` の全文を1段落で出すのではなく、`blocks` の `paragraphs` / `items` の順に構造化本文を表示し、`metric` / `turn` の segment を強調する。カード見出しは `visualStatement ?? statement` から導出したバッジのみを表示し、`lead` は描画しない。変更フローは `visualStatement ?? statement` から導出して維持する。比較セクション末尾の「参考資料」アコーディオンには当期プレゼンテーション詳細と期間別（前期／当期／前々期）に集約・URL重複排除された出典一覧が格納される。

1. `lib/data/companies/ntt.ts` と `ntt-quarterly.ts` の実データ・出典を Zod スキーマで検証する。欠損、不正 URL、単位不一致、非整数、`NaN` は fail fast する。
2. `deriveQuarterlyValues(records, metricKey)` が `quarterPeriodIds` の順に10件を返す。Q1は `C(Q1)`、Q2は `C(Q2) − C(Q1)`、Q3は `C(Q3) − C(Q2)`、Q4は `C(Q4) − C(Q3)` とする。
3. 算出は整数の減算のみで、丸め・換算・按分・前年比逆算は行わない。負値はクランプせずそのまま保持する。入力の累計レコードは変更しない。
4. 各単独値レコードは `derivedFrom`（Q1は1件、Q2〜Q4は2件）と参照元の `source` を保持する。`getQuarterlySeries` が3指標を固定順でまとめ、出典を URL で重複排除する。
5. `app/companies/[slug]/page.tsx` は `summary` と `presentation` のみを保持し、SSG でページを生成する。
6. `CompanyPage` は通常のアンカーを持つページ内目次を描画し、決算概要・前期/当期比較の各見出しIDへ移動できるようにする。
7. `EarningsSummaryView` → `QuarterlyChart` ×3 + `SourceList`（ネイティブ `<details>` アコーディオン）の順に描画する。`SourceList` は3系列の出典と `summary.sources` を URL で重複排除し、セクション末尾にネイティブ `<details>` アコーディオンとして描画する。
8. `QuarterlyChart` は同じ `points` 配列から棒・`<desc>`・キャプション・隠し表を生成し、数値を二重管理しない。481px以上719px以下で図を横スクロールさせる場合は、名前付きでキーボード操作できる viewport に SVG を置き、短い操作案内を表示する。480px以下ではSVGをカード幅にフィットさせて横スクロールを無効化し、x軸を `24Q1` 形式、y軸を兆・億表記に切り替える。出典の詳細は `SourceList` に集約し、グラフ側には短い注記だけを置く。
9. y軸の step・上限・下限はその指標の10値から算出する。下限は `min(0, 最小値)`、上限は `max(0, 最大値)` を `1 / 2 / 2.5 / 5 × 10^n` の nice step で丸める。3指標でスケールを共有しない。

## Component Tree

```text
CompanyPage
├── SectionNav（「ページ内目次」/ 2つの通常アンカー）
├── EarningsSummaryView
│   ├── QuarterlyChart ×3, FcfChart ×1（figure / h3 / 横スクロール案内（481〜719px） / 名前付き・focusable region / role=img の inline SVG（480px以下はフィット表示・短縮ラベル・コンパクト目盛り） / figcaption / 視覚的に隠した table）
│   └── SourceList ×1（ネイティブ <details> アコーディオン / 出典ラベルのリンク一覧・取得日）
└── PresentationComparison（観点 ×3、前期/当期 ×2、カード見出しバッジ + 内容別ブロック + 列挙リスト、変更フロー、参考資料 <details> アコーディオン（当期プレゼンテーション内容 ＋ 期間別に集約された出典一覧））
```

## Requirements
- WHEN 決算スタンスまたは予想スタンスのカードを表示すると、THEN 主出典に加えて社長記者会見の追加出典リンクが参考資料アコーディオン内で期間別に表示される。
- WHEN 当期の決算・予想スタンスを表示すると、THEN 社長説明による加筆が各指定ブロックの末尾に表示され、バッジ・変更フローは加筆前の本文から導出されたまま変わらない。
- WHEN 企業ページを表示すると、THEN 「前期と当期の決算プレゼンテーション比較」の下に3観点×前期/当期の記述と、末尾の参考資料アコーディオン（出典リンク・取得日 2026-11-26）が表示される。
- WHEN 決算スタンスまたは予想スタンスのカードを表示すると、THEN 3ブロック構成の見出しが表示される。決算スタンスは「全体の推移」と増収/減収要因と増益/減益要因、予想スタンスは「予想サマリー」と増収予想要因と増益予想要因（増益と減益が混在する場合は「増益・減益予想要因」）で、各カードの実態に合わせて方向を反映した名前にする。
- WHEN 比較記述を描画すると、THEN `blocks` の `paragraphs` / `items` の順に本文が表示され、`metric` / `turn` の segment が強調表示される。カード見出しはバッジのみを表示し、`lead` は重複表示しない。
- WHEN 注目トピックのカードを表示すると、THEN カード上部のアクセント線のみを表示し、`termTitle` と `termVisual` の下線は表示しない。
- WHEN `structuredStatement(entry)` を計算すると、THEN `entry.statement` と完全一致し、不一致なら Zod スキーマ検証が失敗する。
- WHEN 2026年度第1四半期の資料に通期業績予想の記載がないとき、THEN 今後の予想スタンスの前期側に前々期(2025年度通期決算)の資料を用いた旨の注記が表示される。

### R1: ページ構成

WHEN 企業ページを表示すると、THEN h2 は「決算概要」「前期と当期の決算プレゼンテーション比較」の2つになる（旧「決算プレゼンテーション」節は存在しない）。
WHEN 企業ページを表示すると、THEN 「通期業績予想」「配当」という文字列も旧来の比較表や3本の比較グラフも存在しない。
WHEN 決算概要を表示すると、THEN 「2024年度Q1〜2026年度Q2まで」「2026年度はQ2まで公表済み」がテキストで示される。
WHEN 決算概要の末尾を表示すると、THEN ネイティブ `<details>` アコーディオン（summary「出典」、デフォルト閉）内にURL重複排除後の短信ラベルがリンク付きで一覧表示され、取得日 `2026-11-26` が示される。
WHEN 出典一覧を表示すると、THEN 生URL文字列は画面に出ず、URLは各ラベルのリンク先としてのみ保持される。
WHEN 企業ページを表示すると、THEN 比較セクション末尾の「参考資料」アコーディオン（ネイティブ `<details>`、デフォルト閉）内に、当期プレゼンテーションのタイトル・公開日・要点リスト・PDFリンクと、期間別（前期／当期／前々期）にグループ化・URL重複排除された出典一覧が含まれ、比較カード内には出典が表示されない。

### R2: データ・算出の検証

WHEN 累計レコードに `periodId` / `metricKey` / `cumulativeValue` / `unit` / `source` が揃っていると、THEN `cumulativeRecordSchema` は受け付ける。
WHEN `metricKey` に3指標以外の文字列を渡すと、THEN 型チェックとスキーマ検証は失敗する。
WHEN 表示対象 `periodId` に `fy2026-q3` または `fy2026-q4` を渡すと、THEN 型チェックが失敗する。
WHEN Q1の単独値を算出すると、THEN `C(Q1)` と等しい値が返る。
WHEN Q2/Q3/Q4の単独値を算出すると、THEN それぞれ `C(Qn) − C(Qn-1)` と等しい整数値が返る。
WHEN 3指標の累計値を渡すと、THEN 2024年度Q1から2026年度Q2までの10件が同じ順序で返る。
WHEN 単独値が負になると、THEN `0` にクランプせず負値を保持する。
WHEN 必要な累計値が欠落、`NaN`、非整数、または単位不一致の場合、THEN 部分配列を返さず例外を投げる。
WHEN 算出関数を呼び出すと、THEN 入力の累計レコードは変更されない。

### R3: グラフ描画

WHEN 決算概要を表示すると、THEN 営業収益・営業利益・当社に帰属する四半期利益・フリーキャッシュフローの4指標がこの順で h3 として表示される。
WHEN `QuarterlyChart` を描画すると、THEN 指標ごとに10本の rect が時系列順で描画される。
WHEN 年度の切れ目を描画すると、THEN 2024Q4|2025Q1 と 2025Q4|2026Q1 の2か所に区切り線があり、年内は等間隔になる。
WHEN グラフを見出しを描画すると、THEN 「2024年度」「2025年度」「2026年度」の3つが表示され、2026年度はQ2までと明記される。
WHEN x軸を描画すると、THEN 年度と `Q1`〜`Q4` の2段ラベルがあり、480px以下では実効9px程度の `24Q1` 形式に切り替わり、隣のラベルと重ならない。
WHEN 棒を描画すると、THEN 年内は同色で、2024/2025/2026の順に明度・彩度が段階的に変わる。
WHEN 各グラフのy軸を描画すると、THEN 0を含む4〜6本の目盛りが等間隔で、目盛り数値は桁区切りになる。480px以下では通常ラベルを隠し、1,000,000以上は `4兆`、それ未満は `2,000億` のような実効8px程度のコンパクト表記に切り替えて左マージン内に収める（0は `0`）。
WHEN 0の目盛りを描画すると、THEN ベースラインのみ他より区別できる。
WHEN 目盛りを描画すると、THEN グリッド線は目盛り1本につき1本で、区切り線2本が追加される。
WHEN 負値を含むグラフを描画すると、THEN 0より下の領域と目盛りが描画され、棒は実際の負値の高さを持つ。
WHEN 3指標を描画すると、THEN 各グラフは自指標の10値だけで独立にスケールし、他指標の値で正規化されない。
WHEN グラフを描画すると、THEN y軸上部とキャプションに「百万円」の単位が表示され、480px以下では年度グループラベルが実効9px程度に拡大され、単位ラベルも拡大される。
WHEN キャプションを描画すると、THEN 単位・「累計値の差し引き」・「2026年度はQ2まで公表済み」の短い注記のみが表示され、出典名・生URL・取得日は表示されない。
WHEN グラフ対象外の指標を含む決算概要を表示すると、THEN その指標の数値はページ上に表示されない。

### R4: アクセシビリティとレイアウト

WHEN SVG を描画すると、THEN `role="img"` と `<title>` / `<desc>` が付き、`desc` に10四半期分の値・単位・算出方法・「2026年度はQ2まで公表済み」が含まれ、生URL・出典名・取得日は含まれない。
WHEN グラフを描画すると、THEN 視覚的に隠した table に10行の値と単位・算出方法が含まれ、生URL・出典名・取得日は含まれず、`aria-hidden` で隠さない。
WHEN 年度・四半期を提示すると、THEN 色だけではなくテキストラベルでも判別できる。
WHEN 企業詳細を表示すると、THEN 「ページ内目次」が2つの通常アンカーを表示し、決算概要・前期/当期比較の各見出しIDへ一意に到達できる。
WHEN 480px以下で表示すると、THEN グラフカードは1列に並び、SVGは `width:100%` / `height:auto` でカード幅にフィットして10四半期すべてが横スクロールなしで見え、ページ全体にも横はみ出しがない。横スクロール案内と groupNote は表示されず、年度ラベルと目盛りが重ならない。
WHEN 481px以上719px以下で表示すると、THEN 720単位幅のSVGを横スクロールできる viewport 内に保ち、ページ全体に横はみ出しを発生させない。481px以上の表示は従来のレイアウトを維持する。
WHEN 481px以上719px以下の横スクロール可能なグラフ viewport を表示すると、THEN region は指標名からなるアクセシブルな名前を持ち、`tabIndex="0"` と `aria-describedby` で視認可能なスクロール案内に関連付けられる。
WHEN 481px以上719px以下のグラフ viewport にキーボードフォーカスがあると、THEN `Tab` で到達でき、`:focus-visible` の輪郭が見え、矢印キーで10期間の全点へ横スクロールできる。
WHEN 狭幅用 viewport 内にグラフを表示すると、THEN SVG の10本の四半期データと視覚的に隠した10行の表を維持する。
WHEN `forced-colors: active` の場合、THEN 2024/2025/2026の棒は塗り・ストローク・破線によって区別できる。
WHEN `prefers-reduced-motion: reduce` の場合、THEN 追加したアニメーションは無効化される。
