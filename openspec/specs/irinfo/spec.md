# irinfo 仕様

企業ページは、主要4指標の2024年度Q1〜2026年度Q2までの四半期単独値を並べた決算概要と、2025年度・2026年度第2四半期中間期累計のセグメント構成前年同期比比較、当期の収益から営業利益までと営業利益から帰属利益までを示す2つのウォーターフォールチャート、前期と当期の見解セクションを表示する。旧「決算プレゼンテーション」節は廃止され、比較セクション末尾の「参考資料」アコーディオンへ統合された。単独値は公式決算短信の累計値から差し引きで算出し、累計値と出典をデータとして保持する。

## Data Sources
- 比較データの決算スタンス前期/当期と予想スタンス前期側/当期は主出典に加え `additionalSources` を1件持つ。決算スタンス前期は 2026年度第1四半期決算について(社長記者会見)（https://group.ntt/jp/corporate/press_conference/2026/08/260806.html）、決算スタンス当期と予想スタンス当期は 2026年度第2四半期決算について(社長記者会見)（https://group.ntt/jp/corporate/press_conference/2026/11/261104.html）、予想スタンス前期側は 2025年度決算について(社長記者会見)（https://group.ntt/jp/corporate/press_conference/2026/05/260508.html）を追加出典とし、取得日は 2026-11-26。注目トピックには追加出典を付与しない。
- `lib/data/presentation-comparison.ts`: 3観点×前期/当期の比較データと Zod スキーマ。各記述は確定稿の全文 `statement` に加え、`lead` と `blocks`（`label` / `paragraphs` / `items`）に分割した構造化本文を持つ。segment は `text` と任意の `emphasis`（`metric` / `turn`）からなる。当期の決算・予想スタンスは加筆後の全文を `statement` に持ち、加筆前の全文を `visualStatement` に保持する。`structuredStatement()` が `lead` → `blocks` の `paragraphs` / `items` の順に連結した本文は `statement` と完全一致し、不一致なら Zod 検証が失敗する。前期=2026年度第1四半期（https://group.ntt/jp/ir/library/presentation/2026/260806.pdf）、当期=2026年度第2四半期（https://group.ntt/jp/ir/library/presentation/2026/261104.pdf）、今後の予想スタンスの前期側=前々期・2025年度通期決算（https://group.ntt/jp/ir/library/presentation/2025/260508.pdf）。取得日はすべて 2026-11-26。

- 利益要因を持つ実績ブロックの任意属性 `profitAnalysis` は、対象指標（営業利益/親会社所有者帰属利益）、方向、IFRS基準、比較期間（四半期単独/累計）、前年値・当年値・差分、根拠種別（会社説明/決算数値からの計算）、算術ブリッジおよび直接参照する決算短信を保持する。NTT Q1/Q2は各四半期決算短信（https://group.ntt/jp/ir/library/results/2026/pdf/fy2026q1kessan0806.pdf、https://group.ntt/jp/ir/library/results/2026/pdf/fy2026q2kessan1104.pdf）、楽天 Q2/Q3は各四半期決算短信のIFRS連結損益計算書（https://corp.rakuten.co.jp/investors/assets/doc/documents/26Q2tanshin_J.pdf、https://corp.rakuten.co.jp/investors/assets/doc/documents/26Q3tanshin_J.pdf）を出典とする。取得日はNTTが 2026-11-26、楽天が 2026-11-29。

- `lib/data/companies/ntt.ts`: 企業情報、決算概要の期間・出典、決算プレゼンテーション。取得日は `2026-11-26`。
- `lib/data/companies/ntt.ts` と `lib/data/companies/rakuten.ts`: 当期の `operatingRevenue`、`operatingIncome`、`netIncomeAttributableToOwners` および各指標の単位・出典。任意の `profitBreakdown` は当期の二つの利益区間に属する符号付き科目、単位、決算短信URL、取得日を保持する。NTTの収益から営業利益は人件費・減価償却費と除却費・経費・その他（減損損失と租税公課の合算）、楽天は営業費用と「その他」（その他の収益6,919とその他の費用△58,556の純額△51,637百万円）に分ける。両社の営業利益から帰属利益は金融収益・費用、法人税等、持分関連に分け、持分関連は持分法損益から非支配持分帰属利益を控除する。単位は百万円で、2つのウォーターフォールチャートはこのデータと指標値を使用する。
- `lib/data/companies/ntt-quarterly.ts`: 10累計期間×3指標の累計値、出典、そこから導出した `nttQuarterlySeries` に加え、営業CF・投資CF・設備投資の累計値と出典を持つ。営業CFと設備投資の四半期単独値、および `営業CF − 設備投資額` から導出したFCFを `FcfSeries` として保持する。取得日はすべて `2026-11-26`。
- `lib/data/segment-composition.ts`: Zodスキーマと、前年同期・今期のセグメント比較値および正負を分けたsigned stack view modelの生成ロジック。構成比の100%正規化は行わない。
- `lib/data/companies/ntt-segments.ts`: NTTの2025年度・2026年度第2四半期中間期累計のセグメント比較実データと出典。収益は外部顧客向けで、各期の収益合計は6,772,713・7,362,154百万円。セグメント利益小計は966,150・843,968百万円、消去・調整は△21,121・△13,895百万円、連結営業利益は945,029・830,073百万円。
- セグメント前年同期・今期比較の出典はNTT 2026年度第2四半期決算短信（2026-11-04）の12–13ページ。前中間期は2025-04-01〜2025-09-30、当中間期は2026-04-01〜2026-09-30。各期・同資料内の前年同期比較列を使用し、単位は百万円。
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

1. `lib/data/companies/ntt.ts` と `ntt-quarterly.ts` の実データ・出典を Zod スキーマで検証し、`segment-composition.ts` のスキーマ検証（合計整合・消去整合・固定順）を行う。欠損、不正 URL、単位不一致、非整数、`NaN` は fail fast する。
2. `deriveQuarterlyValues(records, metricKey)` が `quarterPeriodIds` の順に10件を返す。Q1は `C(Q1)`、Q2は `C(Q2) − C(Q1)`、Q3は `C(Q3) − C(Q2)`、Q4は `C(Q4) − C(Q3)` とする。
3. 算出は整数の減算のみで、丸め・換算・按分・前年比逆算は行わない。負値はクランプせずそのまま保持する。入力の累計レコードは変更しない。
4. 各単独値レコードは `derivedFrom`（Q1は1件、Q2〜Q4は2件）と参照元の `source` を保持する。`getQuarterlySeries` が3指標を固定順でまとめ、出典を URL で重複排除する。セグメント比較は期間順・4区分の固定順・金額合計・利益調整式を検証後、signed stack view modelをスキーマ検証して描画する。
5. `app/companies/[slug]/page.tsx` は `summary` と `presentation` のみを保持し、SSG でページを生成する。
6. `CompanyPage` は通常のアンカーを持つページ内目次を描画し、決算概要・前期/当期比較の各見出しIDへ移動できるようにする。
7. `EarningsSummaryView` → `QuarterlyChart` ×3 + `FcfChart` + `SegmentBandChart`（見出し「セグメント構成前年同期比比較」） + `ProfitWaterfallChart` ×1（既存wrapper） + `SourceList`（ネイティブ `<details>` アコーディオン）の順に描画する。`ProfitWaterfallChart` は「当期の収益から営業利益まで」を示す `ProfitWaterfallFigure` `stage="operating"` と、「当期の営業利益から帰属利益まで」を示す `stage="attributable"` の2つを子に持つ。前者は当期の `operatingRevenue` と `operatingIncome`、後者は `operatingIncome` と `netIncomeAttributableToOwners` を各々ゼロ基準の合計棒として使い、共通の `profitBreakdown` から該当区間の科目別棒を展開する。各figureは独立した金額軸・アクセシブルな名前・値表を持つ。単位・有限値・区間差額が一致しない内訳は該当区間を差額1本で表し、基本指標の欠損または不整合は該当figureだけにデータ不足を示す。`SourceList` は各種系列とセグメント比較の出典、`summary.sources` を URL で重複排除し、セクション末尾にネイティブ `<details>` アコーディオンとして描画する。
8. `QuarterlyChart` ×3 は同じ `points` 配列から棒・`<desc>`・キャプション・隠し表を生成し、数値を二重管理しない。481px以上719px以下で図を横スクロールさせる場合は、名前付きでキーボード操作できる viewport に SVG を置き、短い操作案内を表示する。480px以下ではSVGをカード幅にフィットさせて横スクロールを無効化し、x軸を `24Q1` 形式、y軸を兆・億表記に切り替える。出典の詳細は `SourceList` に集約し、グラフ側には短い注記だけを置く。
9. `FcfChart` は `FcfSeries.points` から営業CF棒・符号反転した設備投資棒・FCF折れ線とマーカー、SVG説明、短いキャプション、支援技術から利用可能な10行の値表を生成する。最終公表期はfigure内の可視注記（SVG外）に表示する。元の設備投資値はデータ・計算・表で符号を変えず、描画座標の算出時だけ反転する。
10. `QuarterlyChart` のy軸 step・上限・下限は各指標の10値から算出し、下限は `min(0, 最小値)`、上限は `max(0, 最大値)` を `1 / 2 / 2.5 / 5 × 10^n` の nice step で丸める。3指標でスケールを共有しない。`FcfChart` は10期の営業CF・FCF・描画用に符号を反転した設備投資値と0を含む共通domainを使う。
11. 実績比較の利益ブロックに任意の `profitAnalysis` を付与する場合、対象指標・増減方向・IFRS基準・比較期間（単独四半期または累計）・状態・比較値・根拠・出典を保持し、比較値の差分と方向、および指定されたブリッジ合計を Zod で検証する。`unavailable` は数値比較/ブリッジを持たず、実数0の横ばいと区別する。既存の `statement` と構造化本文の一致契約を維持する。
12. `PresentationComparison` は `profitAnalysis` の対象指標と期間を示す根拠ラベルを各利益ブロックに表示し、利益要因に使った決算短信を期間別出典一覧へ加える。主出典・追加出典・利益分析出典は URL で重複排除して集約する。
13. 帰属利益の定性的な背景は独立した欄にせず、既存の帰属利益要因本文へ自然に織り込む。関連する会社説明・質疑応答の資料は期間別参考資料へ集約し、算術ブリッジと会社が説明した背景を本文中で区別する。将来施策を当期実績の原因として扱わない。

## Component Tree

```text
CompanyPage
├── SectionNav（「ページ内目次」/ 2つの通常アンカー）
├── EarningsSummaryView
│   ├── QuarterlyChart ×3（figure / h3 / 横スクロール案内（必要な場合） / 名前付き・focusable region / role=img の inline SVG / figcaption / 視覚的に隠した table）
│   ├── FcfChart ×1（figure / h3 / 内容幅超過時の横スクロール案内 / 名前付き・focusable region / role=img のinline SVG（営業CF・設備投資の棒、FCF線・点、0線） / figure内の可視最新期注記（SVG外） / 短いfigcaption / 支援技術から利用可能な視覚的に隠した10行の値table）
│   ├── SegmentBandChart ×1（figure / h3「セグメント構成前年同期比比較」 / 2025年度・2026年度中間期表示 / 営業収益・営業利益の名前付きrole=img SVGパネル / 各パネルに前年同期・今期のsigned stacked bar / 0線・凡例 / 比較table / 「詳細と注釈」アコーディオン内に利益調整と出典説明）
│   ├── ProfitWaterfallChart ×1（既存wrapper）
│   │   ├── ProfitWaterfallFigure stage="operating" ×1（figure / h3「当期の収益から営業利益まで」 / 収益・営業利益の合計棒と有効な科目別正負フローティング棒、内訳不一致時の差額棒 / role=img のSVG / 独立軸 / アクセシブルな値のtable / 基本指標欠損または不整合時のデータ不足表示）
│   │   └── ProfitWaterfallFigure stage="attributable" ×1（figure / h3「当期の営業利益から帰属利益まで」 / 営業利益・帰属利益の合計棒と有効な科目別正負フローティング棒、内訳不一致時の差額棒 / role=img のSVG / 独立軸 / アクセシブルな値のtable / 基本指標欠損または不整合時のデータ不足表示）
│   └── SourceList ×1（ネイティブ <details> アコーディオン / 出典ラベルのリンク一覧・取得日）
└── PresentationComparison（観点 ×3、前期/当期 ×2、カード見出しバッジ + 内容別ブロック + 列挙リスト、利益分析根拠ラベル（任意）と利益指標別出典、変更フロー、参考資料 <details> アコーディオン（当期プレゼンテーション内容 ＋ URL重複排除・期間別に集約された出典一覧））
```

## Requirements
- WHEN 決算スタンスまたは予想スタンスのカードを表示すると、THEN 主出典に加えて社長記者会見の追加出典リンクが参考資料アコーディオン内で期間別に表示される。
- WHEN 当期の決算・予想スタンスを表示すると、THEN 社長説明による加筆が各指定ブロックの末尾に表示され、バッジ・変更フローは加筆前の本文から導出されたまま変わらない。
- WHEN 企業ページを表示すると、THEN 「前期と当期の見解」の下に3観点×前期/当期の記述と、末尾の参考資料アコーディオン（出典リンク・取得日 2026-11-26）が表示される。
- WHEN 決算スタンスまたは予想スタンスのカードを表示すると、THEN 3ブロック構成の見出しが表示される。決算スタンスは「全体の推移」と増収/減収要因と増益/減益要因、予想スタンスは「予想サマリー」と増収予想要因と増益予想要因（増益と減益が混在する場合は「増益・減益予想要因」）で、各カードの実態に合わせて方向を反映した名前にする。楽天の2026年12月期第3四半期当期予想スタンスでは、利益要因に財務方針を含むブロックを「利益・財務方針」とする。
- WHEN 比較記述を描画すると、THEN `blocks` の `paragraphs` / `items` の順に本文が表示され、`metric` / `turn` の segment が強調表示される。カード見出しはバッジのみを表示し、`lead` は重複表示しない。
- WHEN 注目トピックのカードを表示すると、THEN カード上部のアクセント線のみを表示し、`termTitle` と `termVisual` の下線は表示しない。
- WHEN `structuredStatement(entry)` を計算すると、THEN `entry.statement` と完全一致し、不一致なら Zod スキーマ検証が失敗する。
- WHEN 2026年度第1四半期の資料に通期業績予想の記載がないとき、THEN 今後の予想スタンスの前期側に前々期(2025年度通期決算)の資料を用いた旨の注記が表示される。
- WHEN NTTまたは楽天の決算スタンス実績カードに利益分析を表示すると、THEN 「営業増益/減益要因」の直後に「帰属利益増益/減益要因」を置き、それぞれの指標の前年同期差から独立に決めた方向を表示する。
- WHEN 利益分析の指標方向が一致しない（楽天2026年12月期Q3など）と、THEN 営業利益の見出し方向を帰属利益へ伝播させず、両ブロックを各自の比較値に沿った見出しで表示する。
- WHEN 同一カードの営業利益分析と帰属利益分析を表示すると、THEN 両者の `profitAnalysis` は同一の会計基準・比較期間区分（単独四半期/累計）・前年対象期間・当年対象期間を参照し、異なる指標の比較であっても期間条件を混在させない。
- WHEN 営業利益分析を表示すると、THEN 見出しの根拠ラベルに連結IFRS営業利益と比較期間（四半期単独/累計）を示し、利益要因は会社説明に基づくことを明示する。連結IFRS営業利益の比較値と前年差を別項目で繰り返し読み上げない。楽天のセグメント別Non-GAAP営業利益の会社説明はIFRS連結営業利益と区別して示す。内部の利益分析データではIFRS基準・比較値・算術ブリッジを保持し、帰属利益分析ではIFRS親会社帰属利益・比較期間・比較数値・出典を示す。NTT 2026年度Q1は単独Q1、NTT 2026年度Q2は中間期累計、楽天Q2/Q3はそれぞれ単独四半期として扱い、累計値を単独値に流用しない。
- WHEN 帰属利益の前年値が負で当年値が0である、THEN 損失がゼロまで縮小した状態として示し、黒字転換とは表示しない。WHEN 帰属利益の前年値が負で当年値が正である、THEN 損失から黒字への転換として示し、ゼロ到達と区別する。
- WHEN 利益の増減要因を説明すると、THEN 一次資料が会社の因果説明として示す内容と、決算短信の損益計算書項目差分から算出したブリッジを区別し、算術分解を会社が直接説明した原因として表示しない。ブリッジを持つ場合は比較差分と一致させる。
- WHEN 帰属利益要因を表示すると、THEN 独立したヘッドライン段落を設けず、既存の要因リスト内で「税効果：」のように主要因の名称と短い説明を組にして示す。支配的な要因から順に並べ、判断に必要な数値・比較期間・出典の根拠を続ける。楽天では営業利益から金融損益・持分法投資損益・税金費用・非支配持分を経て親会社帰属利益に至る流れを読み解き、税効果や金融損益の寄与が支配的な場合はその点を明示する。関連する会社説明・質疑応答は背景を確認する資料として使い、算術ブリッジと会社が直接説明した背景を区別する。将来施策・見通しを当期実績の直接原因として扱わない。
- WHEN NTTの2026年度第1四半期または第2四半期の帰属利益要因を表示すると、THEN 見出しを「帰属利益の内訳」とし、営業利益と前年同期比較を含めず、税引前利益、法人所得税費用、非支配持分、当社帰属利益を対象期間の順に示す。第1四半期は単独値、第2四半期は上期累計値を用いる。
- WHEN 楽天の2026年12月期第3四半期の帰属利益要因を表示すると、THEN 前年差の説明を外し、「金融損益：」「税負担：」の要因名を見出しに、営業利益のほぼ全額を金融損益等が相殺すること、税引前小幅黒字が税金費用で連結損失となり非支配持分控除後に親会社帰属損失となることを簡潔に示す。
- WHEN 楽天の2026年12月期第2四半期の帰属利益要因を表示すると、THEN 「金融損益：」で営業利益から税引前利益までを示し、「税効果：」で税金費用から連結利益、非支配持分控除後の親会社帰属利益までを順に示す。前年同期差の独立した要因項目は設けない。
- WHEN 対象資料を確認しても帰属利益の増減に直接結びつく定性説明が見つからないと、THEN 根拠のない要因説明を加えず、決算短信の算術ブリッジをその性質が分かる形で示す。
- WHEN 利益比較値が0の差分である、または比較値/根拠が利用できないと、THEN 0は横ばいとして扱い、データ未入手は型付き `unavailable` として数値0・要因なしと区別する。
- WHEN 利益分析の直接出典が参考資料へ集約されると、THEN 各利益ブロックの出典を主出典・追加出典とともに期間グループへ加え、同一URLを重複表示しない。
- WHEN 予想スタンスまたは注目トピックを表示すると、THEN 利益分析の実績用構造を適用せず、既存の予想要因・注目トピックの本文、見出し、表示順、バッジ/変更フローを維持する。

### R1: ページ構成

- WHEN 企業ページを表示すると、THEN h2 は「決算概要」「前期と当期の見解」の2つになる（旧「決算プレゼンテーション」節は存在しない）。
- WHEN 企業ページを表示すると、THEN 「通期業績予想」「配当」という文字列も旧来の比較表や3本の比較グラフも存在しない。
- WHEN 決算概要を表示すると、THEN 「2024年度Q1〜2026年度Q2まで」「2026年度はQ2まで公表済み」がテキストで示される。
- WHEN 決算概要の末尾を表示すると、THEN ネイティブ `<details>` アコーディオン（summary「出典」、デフォルト閉）内にURL重複排除後の短信ラベルがリンク付きで一覧表示され、取得日 `2026-11-26` が示される。
- WHEN 出典一覧を表示すると、THEN 生URL文字列は画面に出ず、URLは各ラベルのリンク先としてのみ保持される。
- WHEN 企業ページを表示すると、THEN 比較セクション末尾の「参考資料」アコーディオン（ネイティブ `<details>`、デフォルト閉）内に、当期プレゼンテーションのタイトル・公開日・要点リスト・PDFリンクと、期間別（前期／当期／前々期）にグループ化・URL重複排除された出典一覧が含まれ、比較カード内には出典が表示されない。

### R2: データ・算出の検証

- WHEN 累計レコードに `periodId` / `metricKey` / `cumulativeValue` / `unit` / `source` が揃っていると、THEN `cumulativeRecordSchema` は受け付ける。
- WHEN `metricKey` に3指標以外の文字列を渡すと、THEN 型チェックとスキーマ検証は失敗する。
- WHEN 表示対象 `periodId` に `fy2026-q3` または `fy2026-q4` を渡すと、THEN 型チェックが失敗する。
- WHEN Q1の単独値を算出すると、THEN `C(Q1)` と等しい値が返る。
- WHEN Q2/Q3/Q4の単独値を算出すると、THEN それぞれ `C(Qn) − C(Qn-1)` と等しい整数値が返る。
- WHEN 3指標の累計値を渡すと、THEN 2024年度Q1から2026年度Q2までの10件が同じ順序で返る。
- WHEN 単独値が負になると、THEN `0` にクランプせず負値を保持する。
- WHEN 必要な累計値が欠落、`NaN`、非整数、または単位不一致の場合、THEN 部分配列を返さず例外を投げる。
- WHEN 算出関数を呼び出すと、THEN 入力の累計レコードは変更されない。

### R3: グラフ描画

WHEN 決算概要を表示すると、THEN 営業収益・営業利益・当社に帰属する四半期利益・フリーキャッシュフロー・セグメント構成前年同期比比較の5項目がこの順で h3 として表示される。
WHEN `QuarterlyChart` を描画すると、THEN 指標ごとに10本の rect が時系列順で描画される。
WHEN 年度の切れ目を描画すると、THEN 2024Q4|2025Q1 と 2025Q4|2026Q1 の2か所に区切り線があり、年内は等間隔になる。
WHEN グラフを見出しを描画すると、THEN 「2024年度」「2025年度」「2026年度」の3つが表示され、2026年度はQ2までと明記される。
WHEN `QuarterlyChart` のx軸を描画すると、THEN 年度と `Q1`〜`Q4` の2段ラベルがあり、480px以下では実効9px程度の `24Q1` 形式に切り替わり、隣のラベルと重ならない。
WHEN `QuarterlyChart` の棒を描画すると、THEN 年内は同色で、2024/2025/2026の順に明度・彩度が段階的に変わる。
WHEN `QuarterlyChart` のy軸を描画すると、THEN 0を含む4〜6本の目盛りが等間隔で、目盛り数値は桁区切りになる。480px以下では通常ラベルを隠し、1,000,000以上は `4兆`、それ未満は `2,000億` のような実効8px程度のコンパクト表記に切り替えて左マージン内に収める（0は `0`）。
WHEN 0の目盛りを描画すると、THEN ベースラインのみ他より区別できる。
WHEN 目盛りを描画すると、THEN グリッド線は目盛り1本につき1本で、区切り線2本が追加される。
WHEN 負値を含むグラフを描画すると、THEN 0より下の領域と目盛りが描画され、棒は実際の負値の高さを持つ。
WHEN 決算概要の3つの `QuarterlyChart` 指標を描画すると、THEN 各グラフは自指標の10値だけで独立にスケールし、他指標の値で正規化されない。
WHEN `QuarterlyChart` を描画すると、THEN y軸上部とキャプションに「百万円」の単位が表示され、480px以下では年度グループラベルが実効9px程度に拡大され、単位ラベルも拡大される。
WHEN `QuarterlyChart` のキャプションを描画すると、THEN 単位・「累計値の差し引き」・「2026年度はQ2まで公表済み」の短い注記のみが表示され、出典名・生URL・取得日は表示されない。
WHEN `SegmentBandChart` を描画すると、THEN 営業収益と営業利益の2パネルで2025年度Q2中間期累計と2026年度Q2中間期累計のsigned stacked barsが期順に並び、4セグメントの正確な金額を比較できる。
WHEN 営業収益パネルを表示すると、THEN 外部顧客向け収益4区分の前年同期値は2,892,807、2,247,733、1,210,530、421,643百万円、今期値は3,131,242、2,514,919、1,220,807、495,186百万円であり、各期の合計は6,772,713・7,362,154百万円となる。
WHEN 営業利益パネルを表示すると、THEN セグメント利益4区分の前年同期値は474,722、268,977、187,540、34,911百万円、今期値は482,052、144,167、188,247、29,502百万円であり、4区分の小計は966,150・843,968百万円となる。
WHEN セグメント比較を表示すると、THEN 前年同期・今期の棒は同一指標内で同じ0を含む金額スケールを使用し、営業利益の正負の値は0線から別々の方向へ積み上げられる。100%へ正規化しない。
WHEN `SegmentBandChart` を表示すると、THEN 図と比較表に各期・指標・区分の金額、単位百万円、今期−前年同期の前年差が示され、「詳細と注釈」アコーディオン（初期状態は閉）に区分定義・利益調整・合計照合が表示される。
WHEN 利益調整を表示すると、THEN 連結上の消去・調整は棒・セグメント凡例に含まれず、`966,150 + (-21,121) = 945,029` および `843,968 + (-13,895) = 830,073` の式で連結営業利益と照合される。
WHEN `SegmentBandChart` を表示すると、THEN 比較資料への参照が出典一覧に含まれ、グラフのキャプションには生URL・取得日を表示しない。
WHEN `ProfitWaterfallChart` を描画すると、THEN 子の `ProfitWaterfallFigure` `stage="operating"` と `stage="attributable"` がそれぞれの両端指標を独立した0基準の合計棒で示し、その区間の利益内訳を符号付き金額の累積フローティング棒で間に挿入する。NTTの前段は「人件費」「減価償却費・除却費」「経費」「その他」、楽天の前段は「営業費用」「その他」とする。後段は両社とも「金融収益・費用」「法人税等」「持分関連」とする。各figureは個別見出し・金額軸・値表を持ち、値と単位「百万円」を示す。
WHEN 利益区間の内訳が欠損、無効、単位不一致、または区間差額に一致しないと、THEN 該当チャートでは科目別に見せず、両端の値を結ぶ正負対応の差額棒1本で示す。基本指標が欠損、有限数でない、または単位が不一致の場合は該当チャートだけにデータ不足を表示する。
WHEN グラフ対象外の指標を含む決算概要を表示すると、THEN その指標の数値はページ上に表示されない。

### R3-FCF: FCFグラフ

WHEN `FcfChart` を描画すると、THEN 営業CF棒・設備投資棒・FCF折れ線と各期の点マーカーの3系列が時系列順に表示され、FCFの線とマーカーは補助系列の棒より視認できる。
WHEN `FcfChart` の値を描画すると、THEN 元データの設備投資額は符号を変えず保持し、FCFを `営業CF − 設備投資額` で算出し、表示座標を得るときだけ設備投資棒の値を反転する。営業CFと設備投資の負値は反転・絶対値化・クランプせず、ゼロ値の棒はゼロ線上で高さ0となる。
WHEN `FcfChart` のy軸domainを決めると、THEN 営業CF・表示用に符号を反転した設備投資・FCFの全10期の値と0を含む共通domainを用い、0線を他のグリッド線より明確に区別する。
WHEN `FcfChart` を表示すると、THEN 凡例は系列名を棒と線・マーカーの形状に対応させ、色だけに依存しない。
WHEN `FcfChart` のキャプションを描画すると、THEN 「FCFは営業CFから設備投資額を差し引いて算出。設備投資の棒は算出に使う設備投資額の符号を反転して表示。」のように算出と棒の符号の読み方を短く示し、単位・累計差分・最新公表期・出典情報を重ねて表示しない。
WHEN `FcfChart` を描画すると、THEN 単位「百万円」はグラフ内に一度表示し、最終公表期「2026年度はQ2まで公表済み」はfigure内の可視注記（SVG外）に一度表示し、いずれもキャプションで繰り返さない。

### R4: アクセシビリティとレイアウト

WHEN `QuarterlyChart` のSVGを描画すると、THEN `role="img"` と `<title>` / `<desc>` が付き、`desc` に10四半期分の値・単位・算出方法・「2026年度はQ2まで公表済み」が含まれ、生URL・出典名・取得日は含まれない。
WHEN `QuarterlyChart` を描画すると、THEN 視覚的に隠した table に10行の値と単位・算出方法が含まれ、生URL・出典名・取得日は含まれず、`aria-hidden` で隠さない。
WHEN 年度・四半期を提示すると、THEN 色だけではなくテキストラベルでも判別できる。
WHEN 企業詳細を表示すると、THEN 「ページ内目次」が2つの通常アンカーを表示し、決算概要・前期/当期比較の各見出しIDへ一意に到達できる。
WHEN `QuarterlyChart` を480px以下で表示すると、THEN グラフカードは1列に並び、SVGは `width:100%` / `height:auto` でカード幅にフィットして10四半期すべてが横スクロールなしで見え、ページ全体にも横はみ出しがない。横スクロール案内と groupNote は表示されず、年度ラベルと目盛りが重ならない。
WHEN `QuarterlyChart` を481px以上719px以下で表示すると、THEN 720単位幅のSVGを横スクロールできる viewport 内に保ち、ページ全体に横はみ出しを発生させない。481px以上の表示は従来のレイアウトを維持する。
WHEN `QuarterlyChart` の横スクロール可能なviewportを表示すると、THEN region は指標名からなるアクセシブルな名前を持ち、`tabIndex="0"` と `aria-describedby` で視認可能なスクロール案内に関連付けられる。
WHEN `QuarterlyChart` のviewportにキーボードフォーカスがあると、THEN `Tab` で到達でき、`:focus-visible` の輪郭が見え、矢印キーで10期間の全点へ横スクロールできる。
WHEN `FcfChart` を480px以下で表示すると、THEN SVGはカード幅にフィットし、10期すべての年度・四半期ラベルを横スクロールなしで読め、ページ全体に横はみ出しがない。
WHEN `FcfChart` を481px以上で表示し、viewportの実測 `scrollWidth` が `clientWidth` より大きいと、THEN 内容だけが横スクロールし、ページ全体には横はみ出しを発生させず、視認可能なスクロール案内を表示する。
WHEN `FcfChart` のviewportが481px以上で実際に横overflowすると、THEN region は指標名からなるアクセシブルな名前を持ち、`tabIndex="0"` と `aria-describedby` で視認可能なスクロール案内に関連付けられ、キーボードフォーカス時に視認できる輪郭を示す。
WHEN `FcfChart` の横スクロール可能なviewportにキーボードフォーカスがあると、THEN `Tab` で到達でき、矢印キーで10期間の全点へ横スクロールできる。
WHEN `FcfChart` のviewport幅が480px以下、または実測 `scrollWidth` が `clientWidth` 以下の場合、THEN 不要なregion名・`tabIndex`・`aria-describedby` を付与しない。
WHEN `FcfChart` を描画すると、THEN SVGに図名と対象期間を示す `<title>` と、系列・単位・累計差分由来・設備投資棒の符号・値表への案内を簡潔に説明する `<desc>` が付き、全10期の値やfigure内の最新期注記を重複して読み上げない。
WHEN `FcfChart` を描画すると、THEN 視覚的に隠したtableは支援技術から利用可能で `aria-hidden` ではなく、列見出し「営業CF」「設備投資額」「FCF」と10期の値を持ち、設備投資額はデータの元符号で示す。単位と累計差分の注記は表のcaption等で参照でき、生URL・出典名・取得日は含まれない。
WHEN `SegmentBandChart` を描画すると、THEN 収益・利益パネルごとのSVGに `role="img"` と指標名・比較期間を含むアクセシブルな名前と説明が付き、視覚的に隠した比較tableは `aria-hidden` ではなく、2期×4区分の符号付き金額・前年差・合計・調整を保持する。
WHEN 2つの利益ウォーターフォールチャートを表示すると、THEN 各SVGにそれぞれの見出しと当期を示すアクセシブルな名前が付き、支援技術から利用可能な個別の表に両端の合計指標と、有効な場合は全科目、フォールバック時は区間差額が単位付きで示される。正負の増減は色だけに依存せず識別できる。
WHEN いずれかの利益ウォーターフォールチャートのfigure content box幅が560px以下の場合、THEN 各段階は上から下へ並び、金額は横方向に共通の0基準から描画される。両端の合計棒と有効な全科目の増減棒（またはフォールバックの区間差額棒）を維持し、段階名と省略のない金額を横スクロールなしで読める。
WHEN `SegmentBandChart` を480px以下で表示すると、THEN 収益・利益の2パネルは縦積みとなり、各パネル内で前年同期と今期の棒を同時に比較できる。凡例・期間ラベル・0線・負値を識別でき、ページ全体に横はみ出しを生じさせない。
WHEN `SegmentBandChart` の利益値が負、0、正のいずれかの場合、THEN 負値は0線より下、正値は上、0値は0線上に描かれ、値の絶対値化・クランプ・欠損の0補完を行わない。
WHEN `SegmentBandChart` の利益値が正負混在または全て負の場合、THEN 正側・負側の累積端点は独立し、同じ利益パネルの前年同期と今期に共通domainを使用する。棒端は純額合計として説明されない。
WHEN `QuarterlyChart` を `forced-colors: active` で表示すると、THEN 2024/2025/2026年度の棒は塗り・ストローク・破線によって区別できる。
WHEN `prefers-reduced-motion: reduce` の場合、THEN 追加したアニメーションは無効化される。
WHEN `FcfChart` を `forced-colors: active` で表示すると、THEN 営業CF棒・設備投資棒・FCF折れ線とマーカー・0線を色だけに依存せず識別できる。
WHEN `SegmentBandChart` を `forced-colors: active` で表示すると、THEN 4セグメント、前年同期・今期、正負の棒と0線が塗り・輪郭・線種・テキストラベルから識別できる。
WHEN `FcfChart` にアニメーションがあり `prefers-reduced-motion: reduce` が有効な場合、THEN そのアニメーションは無効化または抑制される。

## 楽天グループ（4755）の追加仕様

### Data Sources（楽天）

- `lib/data/companies/rakuten.ts`: 楽天グループ企業情報、決算概要の期間・出典、決算説明資料（取得日 2026-11-29、URL: `https://corp.rakuten.co.jp/investors/assets/doc/documents/26Q3PPT_J.pdf`）。
- `lib/data/companies/rakuten-quarterly.ts`: 楽天の四半期累計PL値・CF値、出典、そこから導出した QuarterlySeries および FcfSeries。楽天短信URLパターンは `https://corp.rakuten.co.jp/investors/assets/doc/documents/{24Q1..26Q3}tanshin_J.pdf`（11期間、取得日 2026-11-29）。設備投資は有形固定資産の取得＋無形資産の取得。
- `lib/data/companies/rakuten-segments.ts`: 楽天のセグメント比較値。インターネットサービス、フィンテック、モバイルの3セグメント、2段照合（内部取引等で Non-GAAP営業利益、Non-GAAP調整で IFRS営業利益）をスキーマで検証する。
- `lib/data/companies/rakuten-presentation-comparison.ts`: 楽天の見解データ。主出典は決算説明資料（26Q2PPT_J.pdf / 26Q3PPT_J.pdf）、追加出典は決算説明会トランスクリプト（26Q2transcript_J.pdf / 26Q3transcript_J.pdf）、取得日は全て 2026-11-29。注目トピックはトランスクリプトを主出典とする。

### Data Flow（楽天）

- `companyPageEntries`（`lib/data/companies/company-registry.ts`）を起点に、各企業の `summary` + `earnings` + `comparison` を共通コンポーネント群へ渡す。
- NTT wrapper と楽天 builder の両方が共通の generic helper（`getQuarterlySeries`, `buildFcfSeries`, `buildSegmentComposition`）を使用する。

### Requirements（楽天）

- WHEN `/companies/rakuten` を開く THEN 2026年12月期 第3四半期（累計）の概要と楽天の出典が表示される。
- WHEN 四半期値を導出する THEN 累計差から単独値を算出し、11期間のラベルと最新期注記が楽天表記になる。
- WHEN FCFを算出する THEN 営業CFから有形+無形の設備投資を差し引き、累計投資CFを保持する。
- WHEN セグメント構成を描画する THEN 3セグメント、負のモバイル損益、2段照合、楽天用ラベルと注記が表示される。
- WHEN 見解セクションを描画する THEN 楽天の3観点6記述とPPT/transcript出典が表示され、NTT出典は混ざらない。
- WHEN 楽天の2026年12月期第3四半期当期予想スタンスを表示する THEN 3番目の見出しは「利益・財務方針」となり、利益要因と財務方針の記述を含み、PMCFの記述を含まない。
- WHEN `/companies/ntt` を開く THEN 既存の文言・数値・出典・型契約が変わらない。
