# 決算概要グラフ表示 実装プラン

> 作成日: 2026-11-26 / 対象: `/home/musegadget/work/irinfo` / 本ファイルはプランのみ。実装は未着手。

## 1. 目的と変更範囲

### 目的
企業ページ（`app/companies/[slug]/page.tsx`）を、主要3指標の**前年同期 vs 当期の棒グラフ**と**決算プレゼンテーション**だけを読むページに絞り込む。数値の比較を表の読み取りではなくグラフの形で行えるようにしつつ、正確な数値・出典・取得日は失わない。

### スコープ内（変更するもの）
| 対象 | 変更内容 | 根拠ファイル |
|---|---|---|
| 通期業績予想セクション | ページから削除 | `app/companies/[slug]/page.tsx:86-91` |
| 配当セクション | ページから削除 | `app/companies/[slug]/page.tsx:92-97` |
| `GuidanceView` | 不要になるためコンポーネントごと削除 | `components/guidance/guidance.tsx` |
| 予想・配当データ | `nttForecastGuidance` / `nttDividendGuidance` / `nttGuidance` を削除 | `lib/data/companies/ntt.ts:118-176` |
| `guidanceSchema` / `Guidance` 型 | 参照が消えるため削除 | `lib/data/schema.ts:52-56, 87` |
| 予想・配当のテスト | 対象機能が消えるため削除（弱化・温存しない） | `tests/components/guidance.test.tsx` |
| 決算概要の表 | `<table>` を削除し、3指標グラフに置換 | `components/earnings-summary/earnings-summary.tsx:24-57` |
| 決算概要のテスト | 表アサーションを削除し、グラフ/数値/出典のアサーションへ書き換え | `tests/components/earnings-summary.test.tsx` |
| ページのメタデータ説明 | 「主要指標と…」→「主要指標のグラフと…」に文言更新 | `app/companies/[slug]/page.tsx:50-54` |
| 未使用 CSS | `.tableWrap` / `.dataTable` / `.numeric` / `.note` と関連メディアクエリを、全参照確認後に削除 | `app/globals.css:163-216, 225-229, 241-246` |
| 前年同期値 | `financialMetricSchema` と NTT データに追加（第3章） | `lib/data/schema.ts:37-43`, `lib/data/companies/ntt.ts:47-116` |

### スコープ外（残すもの・触らないもの）
- `PresentationList` / `components/presentation-list/*` / 決算プレゼンテーションの出典・要点・PDFリンクは**現状のまま残す**（`components/presentation-list/presentation-list.tsx:9-50`）。
- `SourceCitation` は再利用する（`components/source-citation/source-citation.tsx:8-22`）。
- 決算概要の `<h2>決算概要</h2>`、期間表示、`summary.sources` の出典表示は残す。
- グラフ化しない指標（税引前中間利益、EPS、総資産、株主資本、株主資本比率）はデータからは削除しないが、**表示はしない**。
- 新しいチャートライブラリ・フォント・画像は追加しない。

### 完了条件
- 企業ページに h2 は「決算概要」と「決算プレゼンテーション」の2つだけになる。
- 「通期業績予想」「配当」という文字列、および `<table>` がページ上に存在しない。
- 3指標それぞれに前年同期・当期の2本の棒、数値ラベル、前年比が表示される。
- 全数値に既存の決算短信 URL と取得日 `2026-11-26` が紐づき、UI でも確認できる。
- `pnpm test` / `pnpm typecheck` / `pnpm build` とデザインチェッカーが通る。

---

## 2. グラフ設計

### 2.1 基本方針: 指標ごとに分けた棒グラフ（small multiples）
3指標は 7,362,154 / 830,073 / 500,193（百万円）と桁が異なるため、**1つの軸に混ぜない**。指標ごとに独立したグラフ（3枚縦積み）を作り、各グラフ内で「前年同期」「当期」の2本だけを比較する。

| # | 指標（表示ラベル） | 前年同期 | 当期 | 前年比 | key |
|---|---|---:|---:|---:|---|
| 1 | 営業収益 | 6,772,713 | 7,362,154 | +8.7% | `operatingRevenue` |
| 2 | 営業利益 | 945,029 | 830,073 | -12.2% | `operatingIncome` |
| 3 | 当社に帰属する中間利益 | 595,651 | 500,193 | -16.0% | `netIncomeAttributableToOwners` |

- 単位は各グラフに「百万円」と明記する（`formatAmount` の出力に既に含まれる）。
- 前年比は既存 `formatYoyPercent`（`lib/format/number.ts:90-101`）で表示し、増減の符号を既存テストとそろえる（`-12.2%` は決算短信の `△12.2%` と同義）。△表記に変更する場合は整形関数を新設し、テストで固定する。
- ** Past 値・前年比は公式短信の記載値をそのまま使う**。前年比を `value / previousValue` から再計算して上書きしない（丸め差が出るため）。

### 2.2 レイアウトとスケール
```
決算概要 (h2)
  2026年度 第2四半期（中間期）（累計）
  ┌ 営業収益 (h3) ────────────────────────┐
  │ [SVG: 前年同期 | 当期 の2本]          │  ← 装飾は aria-hidden
  │ 前年同期 6,772,713百万円 / 当期 7,362,154百万円 / 前年同期比 +8.7%  ← HTMLテキスト
  └───────────────────────────────────────┘
  ┌ 営業利益 … 同じ形 ┐
  ┌ 当社に帰属する中間利益 … 同じ形 ┐
  出典: 2026年度 第2四半期 決算短信  取得日: 2026-11-26
```

- 各 SVG は `viewBox="0 0 320 160"` 固定、0 をベースラインとし、`max(前年同期, 当期) × 1.1` を上限として棒高を算出する。**軸を途中で切らない**（誤読防止）。上限目盛りは点線1本だけに留め、装飾的な目盛りは置かない。
- 棒の幅・間隔・ラベル位置は3グラフで共通化し、同じ高さの意味が指標間で変わらないことを明示する（「各グラフは独立尺度」である旨をキャプションまたは説明文に短く添える）。
- モバイル幅（390px）ではカード1列・数値テキスト折り返し、1120px でも3カードを縦積みのままとする（横スクロールを復活させない）。

### 2.3 実装方式
- **依存ライブラリなしのインライン SVG**。React サーバーコンポーネント（SSG）で描画し、クライアント JS・WebGL・アニメーションは使わない。既存依存は `next` / `react` / `react-dom` / `zod` のみ（`package.json:12-17`）。
- 新規コンポーネント: `components/metric-chart/metric-chart.tsx`（1指標 = 1グラフ）と `metric-chart.module.css`。必要ならレイアウト用に `components/metric-chart/metric-chart-list.tsx` を追加し、`EarningsSummaryView` は3指標を渡すだけにする。
- 数値テキストは SVG の `<text>` に埋め込まず、**SVG 外の HTML（`<dl>` または `<p>`）に置く**。SVG は棒と補助線だけ。
- 棒高の算出は純粋関数 `getBarHeights(previousValue, currentValue)` として切り出し、単体テスト可能にする（0除算・同値・増減の3ケース）。

### 2.4 色
既存トークン（`app/globals.css:3-24`）のみを使い、新しい色を導入しない。

| 要素 | トークン | 意図 |
|---|---|---|
| 前年同期の棒 | `--color-surface-alt` 塗り + `--color-border` ストローク | 控えめ、比較基準 |
| 当期の棒 | `--color-accent` 塗り | 主役 |
| 補助線 | `--color-border` 点線 | 背景に沈む |
| 数値・見出し | `--color-ink` / `--color-muted` | 可読性 |
| カード背景 | `--color-surface` + `--color-border` + `--radius` | 既存 `.surface` と同一 |

- 色だけで意味を伝えない:**各棒の下に「前年同期」「当期」のテキストラベルを必ず置く**。`forced-colors: active` では `stroke: CanvasText` にフォールバックし、2本の区別を線で保つ。
- アニメーションを追加しない（既存の `prefers-reduced-motion` 规定に依存）。

### 2.5 アクセシビリティ
- 各グラフを `<figure>` で包み、`<figcaption>` に指標名。SVG は `aria-hidden="true"`（`role="img"` にして重複読み上げさせない方針）。
- 数値は HTML テキストとして「前年同期 6,772,713百万円」「当期 7,362,154百万円」「前年同期比 +8.7%」を読み上げ可能な形で置く。色・高さだけに依存しない。
- `h3` で指標名を見出し化し、セクション内の読み上げ順が「見出し → 数値 → 出典」になるようにする。
- 外部リンクは既存どおり `target="_blank"` + `rel="noopener noreferrer"`、フォーカス可視は `:focus-visible` 既存规定を維持。
- コントラストは既存トークンで確保（`#1f5f8b` / `#17202b` on `#ffffff`）。検査はブラウザで実測する。

### 2.6 出典表示の置き方
- **1セクションに1回だけ**: 既存のとおり `summary.sources.map(...)` を `<SourceCitation>` で決算概要セクション末尾に表示する。各グラフへの重複表示はしない。
- データ側では各 `FinancialMetric` が `sourceUrl` / `retrievedAt` を既に持つため、3指標の出典は `nttKessanSource`（`https://group.ntt/jp/ir/library/results/2026/pdf/fy2026q2kessan1104.pdf`, `retrievedAt: 2026-11-26`）で統一されていることをテストで固定する（`lib/data/companies/ntt.ts:11-22, 47-83`）。

---

## 3. データの持ち方

### 3.1 スキーマ変更（`lib/data/schema.ts:37-43`）
`financialMetricSchema` に前年同期値を追加する。全指標に必須にするとグラフ対象外の8指標にもダミー値が必要になるため、**optional & nullable** とする。

```ts
previousValue: z.number().finite().nullable().optional()
```

- 型 `FinancialMetric` は `z.infer` から自動導出されるため型定義の追加は不要。
- グラフ用には前年同期値が必須の型を別途定義する: `ComparisonMetric = FinancialMetric & { previousValue: number; yoyPercent: number }`。
- 抽出ヘルパ `getComparisonMetrics(summary: EarningsSummary): ComparisonMetric[]` を新設し、対象3キー（`operatingRevenue`, `operatingIncome`, `netIncomeAttributableToOwners`）を順番固定で取り出す。**欠落・null ならthrow（fail fast）** し、サイレントに省かない。
- `earningsSummarySchema` に `.refine` を追加し、`previousValue` がある指標は `yoyPercent` も非 null であることを検証する（片方だけの不完全データをビル時に弾く）。
- 廃止: `guidanceSchema` / `Guidance` 型（`lib/data/schema.ts:52-56, 87`）。

### 3.2 データ投入（`lib/data/companies/ntt.ts:47-83`）
既存3指標のオブジェクトに `previousValue` を1行足すだけ。値・単位・`yoyPercent`・`sourceUrl`・`retrievedAt` は既存のまま維持する。

| key | 追加する `previousValue` |
|---|---:|
| `operatingRevenue` | `6_772_713` |
| `operatingIncome` | `945_029` |
| `netIncomeAttributableToOwners` | `595_651` |

- 削除: `nttForecastGuidance` / `nttDividendGuidance` / `nttGuidance`（`:118-176`）と `Guidance` import（`:6`）。
- `nttEarningsSummary`（`:178-182`）と `nttPresentation`（`:184-203`）は変更しない。

### 3.3 データフロー（変更後）
```
lib/data/companies/ntt.ts (実数値 + previousValue + 出典)
  → lib/data/schema.ts (Zod 検証 / ComparisonMetric 抽出)
  → app/companies/[slug]/page.tsx (Entry に summary と presentation のみ保持)
  → EarningsSummaryView → MetricChart ×3 + SourceCitation
  → PresentationList（据え置き）
```

---

## 4. TDDの進め方

### 4.1 テストリスト（チェックリスト / 1件ずつ Red→Green→Refactor）

**A. 削除の確認**
- [ ] A1: 企業ページをレンダリングすると h2 が「決算概要」「決算プレゼンテーション」の2つだけになる。
- [ ] A2: 同ページに「通期業績予想」「配当」という文字列が存在しない。
- [ ] A3: 同ページに `role="table"` が存在しない（旧表・旧 Guidance テーブルの両方が消えたこと）。
- [ ] A4: `GuidanceView` / `nttForecastGuidance` / `nttDividendGuidance` への参照がリポジトリ内に0件（`grep` で確認する静的チェック）。
- [ ] A5: 決算プレゼンテーションの見出し・要点・PDFリンクが従来どおり表示される（回帰）。

**B. データ / スキーマ**
- [ ] B1: `financialMetricSchema` が `previousValue` を持つ指標を受け付ける。
- [ ] B2: `previousValue: null` / 未指定の指標も受け付ける（グラフ非対象の互換性）。
- [ ] B3: `previousValue` が文字列 / `NaN` なら拒否する。
- [ ] B4: `previousValue` があるのに `yoyPercent` が null なら `earningsSummarySchema` が拒否する。
- [ ] B5: 3指標の `previousValue` が 6,772,713 / 945,029 / 595,651 である。
- [ ] B6: 3指標の `sourceUrl` が決算短信 URL、`retrievedAt` が `2026-11-26` で統一されている。
- [ ] B7: `getComparisonMetrics` が3件を固定順で返す。
- [ ] B8: 対象キーの `previousValue` が欠けたデータで `getComparisonMetrics` が throw する。
- [ ] B9（型レベル）: `ComparisonMetric` から `previousValue` を外すと `@ts-expect-error` が効く（型チェックを Red ゲートにする）。
- [ ] B10（型レベル）: `previousValue: "6772713"` が `@ts-expect-error` で型エラーになる。

**C. グラフ描画**
- [ ] C1: `MetricChart` が指標名を `h3` で描画する。
- [ ] C2: SVG が `aria-hidden="true"` で、棒が2本（`rect` 2要素）描画される。
- [ ] C3: `getBarHeights` が 0 ベースで、当期が前年より大きい場合に当期棒が高い（営業収益）。
- [ ] C4: `getBarHeights` が当期が前年より小さい場合に前年棒が高い（営業利益・中間利益）。
- [ ] C5: `getBarHeights` が同値のとき2本が同じ高さ、0 のとき 0 除算で失敗しない。
- [ ] C6: 数値テキスト「6,772,713百万円」「7,362,154百万円」「+8.7%」が HTML テキストとして取得できる。
- [ ] C7: 残り2指標についても数値と前年比（`-12.2%` / `-16.0%`）が取得できる。
- [ ] C8: ラベル「前年同期」「当期」が各グラフに存在し、色だけに依存しない。
- [ ] C9: グラフ非対象の指標（例: 総資産 48,733,315百万円）がページ上に表示されない。

**D. 出典 / 統合**
- [ ] D1: 決算概要セクションに `SourceCitation` が1回だけ表示され、リンク URL と取得日 `2026-11-26` が確認できる。
- [ ] D2: `EarningsSummaryView` が3つのグラフを描画し、旧表のキャプション「の主要指標」が消えている。
- [ ] D3: 旧「— は未確定値…」注記が消えている（表と一緒に削除）。

### 4.2 サイクルの進め方
1. リスト先頭の1件だけテストを書き、`pnpm test` が**失敗することを確認（Red）**してから最小実装（Green）。最初の Red はモジュール未定義でも可。
2. 2件目の同種テストで三角測量し、仮実装を一般化する。Green の状態を保ってから Refactor（命名・重複・CSS整理）。
3. 関心ごとにコミットを分ける（Red / Green / Refactor、削除と機能追加も混ぜない）。仕様書同期も別コミット。
4. **運用（AGENTS.md 準拠）**: テストの実装は `@fixer` に委譲し、実行・検証ゲート（lint / typecheck / test / build / 表示確認）は Orchestrator が行う。実装差分と委譲内容の一致を確認してからゲートを通す。
5. 設計判断（前年値の optional 化、SVG 直接描画、独立スケール）は ADR 1決定1ファイルで記録し、仕様書へ反映する。

---

## 5. 実装ステップと検証方法

| ステップ | 内容 | 対応テスト | 検証ゲート |
|---|---|---|---|
| 0 | テストリスト確定・設計合意（コードを書かない） | — | 本プラン review |
| 1 | ページの削除: `GuidanceView` 2ブロック、import、`companies` の `forecast` / `dividends` / `guidanceSources`、メタデータ文言を更新 | A1-A3 | `pnpm test`, `pnpm typecheck` |
| 2 | スキーマに `previousValue` と `.refine` を追加、`ComparisonMetric` / `getComparisonMetrics` を Red→Green | B1-B4, B9-B10 | `pnpm test`, `pnpm typecheck` |
| 3 | NTT データに3つの前年同期値を追加、Guidance データを削除 | B5-B8, A4 | `pnpm test`, `pnpm typecheck` |
| 4 | `getBarHeights` と `MetricChart` を Red→Green（SVG + HTML テキスト） | C1-C8 | `pnpm test` |
| 5 | `EarningsSummaryView` の表を3グラフに置換、`SourceCitation` は据え置き | C9, D1-D3 | `pnpm test` |
| 6 | Refactor: `components/guidance/` / `tests/components/guidance.test.tsx` / `guidanceSchema` を削除、未使用 CSS を整理 | A4 | `pnpm test`, `pnpm typecheck`, `pnpm build` |
| 7 | デザイン検証（design スキル フェーズ3）: taste `consistency.mjs` + `gate.mjs`、hallmark `sloplint.mjs --render`、impeccable detect を実行。Floor / P0 を最大3ラウンドで修正 | — | チェッカー結果 |
| 8 | 実ブラウザ表示確認: `pnpm dev` → `/companies/ntt` を 390 / 768 / 1120px で確認。棒高・数値・前年比・出典・フォーカス・外部リンク・モバイル崩れを目視 | A1-A5, C, D | スクリーンショット / DOM 確認 |
| 9 | 仕様書同期: `openspec/specs/irinfo/spec.md` の Data Sources / Data Flow / Component Tree / Requirements を更新し、各要件に WHEN/THEN シナリオを記載（現リポジトリに未存在のため実装時に作成） | — | spec-refs 確認 |
| 10 | 最終ゲート | 全リスト | `pnpm test` → `pnpm typecheck` → `pnpm build` → デザインチェッカー → 表示確認 |

### 検証コマンド（`package.json:5-11`）
```bash
pnpm test        # vitest run
pnpm typecheck   # tsc --noEmit（型レベルテストを含む）
pnpm build       # next build（SSG + データ検証）
pnpm dev         # 表示確認用
```
- `lint` / `format` スクリプトは未定義（package.json に ESLint / Prettier なし）。必要なら別途導入を提案するが、本変更では既存ゲートを優先する。
- ブラウザ確認では「表がない」「3グラフある」「3指標の数値が正確」「出典が1回」「プレゼンが残っている」の5点を必ず確認する。

---

## 6. テクニカルキーポイント

- **単一情報源**: 当期値・前年値・前年比はすべて公式決算短信（`retrievedAt: 2026-11-26`）の記載値。再計算・推測・丸め変更・Added 事実は禁止。
- **比較の可読性**: 桁差が大きいため共有軸を使わない。各グラフ0起点の独立スケール + 単位明記 + 数値テキストで誤読を防ぐ。
- **Zod fail fast**: `previousValue` は optional だが、グラフ対象では `getComparisonMetrics` が必須化して throw。型（`@ts-expect-error`）と実行時の両方で守る。
- **アクセシビリティ**: SVG は `aria-hidden`、数値は HTML テキスト。ラベル・色・ストロークの3重で前年/当期を区別し、forced-colors と reduced-motion を壊さない。
- **依存を増やさない**: チャートライブラリなしのインライン SVG。SSG のままクライアント JS を増やさない。
- **削除の完全性**: コンポーネント・データ・型・テスト・CSS・import・メタデータ文言まで漏れなく落とす。参照残りは `grep` で0件を確認する（テストを消すときは機能ごと消す）。
- **CSS の安全性**: `.tableWrap` / `.dataTable` / `.numeric` は削除前に全利用箇所を再確認する（将来の別セクション利用を誤削除しない）。
- **仕様書同期**: AGENTS.md に従い、実装と並行して `openspec/specs/irinfo/spec.md` を更新（Component Tree から Guidance を削除、MetricChart を追加、Data Sources に `previousValue` を追記）。
- **コミット粒度**: TDD の Red / Green / Refactor と仕様書更新を分ける。機能と削除を1コミットに混ぜない。
