# セグメント構成比 帯グラフ追加計画（2026-11-28）

> 状態: 「セグメント構成比」単一期間100%帯の旧計画。2026-11-29に `shared_plan/segment-composition-yoy-comparison-plan.md` へ置き換えられた。以下の内容は当時の設計履歴として保持し、現在の表示要件には適用しない。

## 0. この計画の位置づけ

- 対象: `/companies/ntt` の「決算概要」セクション。
- 追加するもの: `FcfChart` の直後に、2026年度第2四半期（中間期累計）のセグメント構成比を示す帯グラフ2本。
- この文書は計画のみ。コード・テストの実装は行わない。
- 実装時の検証ゲート: `npm test` / `npm run typecheck` / `npm run build`、1280px・768px・375px の表示確認、`impeccable detect --json --changed`。

---

## 1. 目的と表示仕様

### 1.1 目的

四半期推移（時系列）を見た後に、「当期の売上・利益がどの事業で構成されているか」を1画面で把握できるようにする。既存4チャートと同じカード群の末尾に置き、時系列→当期構成の順で読ませる。

### 1.2 表示内容

| 帯 | ラベル | 分母 | 内訳 |
|---|---|---|---|
| 帯1 | 営業収益 | 連結営業収益 7,362,154 百万円 | 総合ICT / グローバル・ソリューション / 地域通信 / その他 |
| 帯2 | 営業利益 | セグメント利益合計 843,968 百万円 | 同上 |

- 見出し（h3）: `セグメント構成比`
- 期間表示: `2026年度 第2四半期（中間期累計）`
- 帯ラベル: 帯1 `営業収益`、帯2 `営業利益`
- 帯2の補足: `セグメント利益合計 843,968 を分母`
- 凡例: 4セグメントを共通色で表示し、各項目に「営業収益の構成比」と「営業利益の構成比」を併記。
- 注記（キャプション内）:
  - `単位: 百万円`
  - `2026年度第2四半期（中間期累計）`
  - `営業利益はセグメント利益合計 843,968 を分母とし、セグメント間取引消去 △13,895 は含まない（連結営業利益 830,073）。`
  - `割合は小数第1位で表示し、合計が100.0%になるよう調整。`
  - `（6）セグメント情報に基づく`
  - 決算短信名・生URL・取得日はキャプションに書かない（既存テストの制約）。
- 帯2の下に照合行を1行置く:
  - `セグメント利益合計 843,968 − セグメント間取引消去 13,895 ＝ 連結営業利益 830,073`
  - 消去額は会計表記に合わせて `△13,895` と表示してもよい。ただし読み上げ用テキストでは「13,895の控除」と補足する。

### 1.3 構成比（検証済み）

営業収益（分母 7,362,154）:

| セグメント | 金額（百万円） | 素の割合 | 表示（小数1位） |
|---|---:|---:|---:|
| 総合ICT | 3,131,242 | 42.531601% | 42.5% |
| グローバル・ソリューション | 2,514,919 | 34.160098% | 34.2% |
| 地域通信 | 1,220,807 | 16.582199% | 16.6% |
| その他 | 495,186 | 6.726102% | 6.7% |
| 合計 | 7,362,154 | 100% | 100.0% |

営業利益（分母 843,968）:

| セグメント | 金額（百万円） | 素の割合 | 表示（小数1位） |
|---|---:|---:|---:|
| 総合ICT | 482,052 | 57.117331% | 57.1% |
| グローバル・ソリューション | 144,167 | 17.082046% | 17.1% |
| 地域通信 | 188,247 | 22.304993% | 22.3% |
| その他 | 29,502 | 3.495630% | 3.5% |
| 合計 | 843,968 | 100% | 100.0% |

### 1.4 分母の決定（営業利益）

**採用: セグメント利益合計 843,968。**

理由:
- 帯グラフは「全体に対する正の部分の構成」を表す図式であり、4事業の合計が100.0%になる必要がある。
- 連結営業利益 830,073 を分母にすると、4事業の合計は `843,968 / 830,073 × 100 = 101.674…%` となり、100%を超える。
- 消去 △13,895 を負のスライスとして帯に追加すれば数学的には100%にできるが、以下により不採用:
  - 消去は事業セグメントではなく、帯の色・凡例に「消去」という非事業要素が混ざる。
  - 負の幅を持つスライスは「部分の構成」という帯グラフの意味を壊し、モバイルで幅が読めない。
  - 4事業の比較という目的に対して情報価値が低い。
- 代わりに、帯2の直下の照合行とキャプションで「セグメント利益合計 → 消去 → 連結営業利益」を明示し、連結値との差を隠さない。

### 1.5 丸め方針

- 表示は小数第1位（0.1%単位）。
- 単純四捨五入ではなく **最大剰余法（Hamilton法）** で、0.1%単位の合計を必ず `1000`（=100.0%）にする。
- 整数演算で行う（浮動小数の誤差を避ける）:
  1. 各値 `v` について `base = floor(v * 1000 / total)`、`remainder = (v * 1000) % total` を求める。
  2. `1000 - Σbase` を、`remainder` の大きい順に1ずつ配る。
  3. `remainder` が同値の場合は固定順（総合ICT → グローバル・ソリューション → 地域通信 → その他）で先を優先。
- 表示は `formatPercent(tenths / 10)` で `42.5%`、`0.0%` の形式。`100.0%` も省略しない。
- 今回の実データは単純四捨五入でも合計100.0%になるが、将来のデータ変更に耐えるよう最大剰余法を仕様とする。
- `total <= 0`、負の構成値、非整数値は計算時に例外を投げる（0円セグメントは許容し、0.0%として凡例・表に残す）。

---

## 2. デザイン方針

### 2.1 design スキルの使用結果

- `design` スキル（design-taste-frontend / hallmark / impeccable のラッパー）を読み込み、Hallmark の data-viz リファレンスと Impeccable のコンテキスト取得を実行した。
- Hallmark の `theme.mjs deal` は Console / Coral / Dusk の3案を返したが、**採用しない**。`app/globals.css` の先頭で `theme: Rim (by request)` が宣言されており、Hallmark の規則「名前指定テーマが最優先」に従うため。
- Impeccable の `context` は「PRODUCT.md はないが既存の視覚実装が authority。狭い拡張は既存を保持してよい」と返した。よって新テーマは作らず、Rim のトークンとカード構成を拡張する。
- 既存4チャートと同じ「白カード＋1pxヘアライン＋radius 0＋タブラー数字＋コバルトのシグナル」を維持する。

### 2.2 配色（2本の帯で共通）

| セグメント | トークン | 値 | 白文字コントラスト（対 #ffffff） |
|---|---|---:|---:|
| 総合ICT | `--segment-ict` | `var(--color-accent)` = `#1f2de6` | 8.15:1 |
| グローバル・ソリューション | `--segment-global` | `var(--color-accent-2)` = `#0d7480` | 5.49:1 |
| 地域通信 | `--segment-regional` | `#8f544b` | 5.94:1 |
| その他 | `--segment-other` | `#475569` | 7.58:1 |

- 地域通信は既存FCFのレンガ色 `#a3685e`（白文字 4.47:1）をそのまま使わず、同系で暗い `#8f544b` を新設する。白文字の4.5:1を満たすため。
- その他は既存FCFの折れ線色 `#475569` と同値。新規色を増やしすぎない。
- 色だけで識別させない。帯内ラベル（広い画面）、凡例、隠しテーブル、`forced-colors` の境界線で冗長化する。

### 2.3 レイアウト

ワイヤーフレーム（デスクトップ）:

```text
┌──────────────────────────────────────────────────────────┐
│ セグメント構成比                                          │
│ 2026年度 第2四半期（中間期累計）                           │
│                                                          │
│ 営業収益  [総合ICT 42.5%][グローバル 34.2%][地域 16.6%][他 6.7%] │
│ 営業利益  [総合ICT 57.1%][グローバル 17.1%][地域 22.3%][他 3.5%] │
│                                                          │
│ ■ 総合ICT      収益 42.5% / 利益 57.1%                    │
│ ■ グローバル…  収益 34.2% / 利益 17.1%                    │
│ ■ 地域通信     収益 16.6% / 利益 22.3%                    │
│ ■ その他       収益  6.7% / 利益  3.5%                    │
│                                                          │
│ セグメント利益合計 843,968 − 消去 13,895 ＝ 連結営業利益 830,073 │
│ 単位: 百万円・（6）セグメント情報に基づく…                  │
└──────────────────────────────────────────────────────────┘
```

- カード: `fcf-chart.module.css` の `.figure` と同じ `width: min(100%, 772px)`、`padding: var(--space-5)`、`border: 1px solid var(--color-border)`、`border-radius: var(--radius)`。
- 帯の高さ: デスクトップ 44px、≤480px 36px。
- 帯ラベル列: デスクトップは左に `5.5rem` の固定列。≤480px は帯の上にラベルを置く。
- 帯の区切り: セグメント間に `box-shadow: inset -2px 0 0 var(--color-surface)`（最後の要素はなし）。radius 0 を維持。
- 幅は `flex-grow: <percent>; flex-basis: 0` で配分する。`width: %` の合計ズレによる1pxの隙間を避ける。
- 帯内ラベル:
  - ≥720px: 4セグメントすべてに名前を表示（`その他` は約6.7%でも10px・余白2pxで収まる）。パーセントは帯内には出さず凡例に集約。
  - 481〜719px: 構成比10%以上の3セグメントのみ名前を表示。`その他` は凡例で補う。
  - ≤480px: 帯内ラベルなし。凡例を1列にし、名前と両方の構成比を表示。
- 凡例:
  - ≥720px: 2列×2行。各項目は「スウォッチ＋名前」と「収益 x% / 利益 y%」。
  - 481〜719px: 2列。項目内の数値は2行に折り返す。
  - ≤480px: 1列。`収益 42.5%` / `利益 57.1%` を縦に並べ、320px幅でも折り返して収まる。
- タイポグラフィ: 見出しは既存 `.title` と同じ `1.125rem`。帯ラベルは `0.8125rem` 600。帯内ラベルは `0.625rem` 600、白。凡例は `0.75rem`、数値は `font-variant-numeric: tabular-nums`。
- モーション: 追加しない（`prefers-reduced-motion` 対応も不要になる）。
- `forced-colors: active`: 各セグメントに `border: 1px solid CanvasText` を付け、凡例スウォッチは `solid / dashed / dotted / double` で区別する。背景色だけに依存しない。

### 2.4 既存4チャートとの統一

- カードの幅・余白・ボーダー・radius・見出しサイズ・注記の色（`--color-muted`）を `fcf-chart.module.css` から踏襲する。
- コバルトは「総合ICT」に残し、ページ全体のシグナル色と矛盾させない。
- 新しい影・グラデーション・角丸・アニメーションは追加しない。

---

## 3. データ設計

### 3.1 新規 `lib/data/segment-composition.ts`（汎用ロジック）

Zod スキーマ:

```ts
export const segmentKeys = ["ict", "global", "regional", "other"] as const;
export type SegmentKey = (typeof segmentKeys)[number];

export const segmentEntrySchema = z.object({
  key: z.enum(segmentKeys),
  label: z.string().min(1),
  revenue: z.number().int(),
  operatingIncome: z.number().int(),
});

export const segmentCompositionSchema = z
  .object({
    periodId: z.literal("fy2026-q2"),
    periodLabel: z.string().min(1),
    unit: z.literal("百万円"),
    segments: z.array(segmentEntrySchema).length(4),
    totals: z.object({
      revenue: z.number().int(),
      segmentProfit: z.number().int(),
      elimination: z.number().int(),
      operatingIncome: z.number().int(),
    }),
    source: sourceRefSchema,
    note: z.string().min(1),
  })
  .superRefine((value, ctx) => {
    // 1. key が segmentKeys の固定順で重複なし
    // 2. Σrevenue === totals.revenue
    // 3. ΣoperatingIncome === totals.segmentProfit
    // 4. totals.segmentProfit + totals.elimination === totals.operatingIncome
    // 5. 各値が整数（z.number().int() で担保）
  });
```

型:

```ts
export type SegmentComposition = z.infer<typeof segmentCompositionSchema>;

export type SegmentShare = {
  key: SegmentKey;
  label: string;
  value: number;       // 百万円
  rawPercent: number;  // 表示しない。テスト・監査用
  tenths: number;      // 0.1%単位の整数。合計は必ず1000
  percent: number;     // tenths / 10
};

export type SegmentBand = {
  key: "revenue" | "operatingIncome";
  label: "営業収益" | "営業利益";
  total: number;
  shares: readonly SegmentShare[];
  denominatorNote: string;
};

export type SegmentCompositionView = {
  periodLabel: string;
  unit: "百万円";
  bands: readonly [SegmentBand, SegmentBand];
  elimination: number;
  operatingIncome: number;
  source: SourceRef;
  note: string;
};
```

関数:

- `calculateSegmentShares(values: readonly { key; label; value }[], total: number): SegmentShare[]`
  - 検証: `total > 0`、各 `value >= 0`、整数。
  - 整数演算の最大剰余法で `tenths` を決定（1.5節）。
  - 固定順を保持して返す。
- `buildSegmentComposition(composition: SegmentComposition): SegmentCompositionView`
  - `segmentCompositionSchema.parse` で再検証（fail-fast）。
  - 帯1: `segments.map(s => s.revenue)`、分母 `totals.revenue`。
  - 帯2: `segments.map(s => s.operatingIncome)`、分母 `totals.segmentProfit`。
  - 表示用の注記を組み立てる。
- `formatShare(share: SegmentShare): string` は既存 `formatPercent(share.percent)` を使う（新規フォーマッタは作らない）。

### 3.2 新規 `lib/data/companies/ntt-segments.ts`（NTT実データ）

```ts
import { nttKessanSource } from "./ntt";

export const nttSegmentComposition = segmentCompositionSchema.parse({
  periodId: "fy2026-q2",
  periodLabel: "2026年度 第2四半期（中間期累計）",
  unit: "百万円",
  segments: [
    { key: "ict",      label: "総合ICT",                 revenue: 3_131_242, operatingIncome: 482_052 },
    { key: "global",   label: "グローバル・ソリューション", revenue: 2_514_919, operatingIncome: 144_167 },
    { key: "regional", label: "地域通信",                 revenue: 1_220_807, operatingIncome: 188_247 },
    { key: "other",    label: "その他",                   revenue:   495_186, operatingIncome:  29_502 },
  ],
  totals: {
    revenue: 7_362_154,
    segmentProfit: 843_968,
    elimination: -13_895,
    operatingIncome: 830_073,
  },
  source: nttKessanSource,
  note: "2026年度第2四半期決算短信（6）セグメント情報に基づく",
});

export const nttSegmentCompositionView = buildSegmentComposition(nttSegmentComposition);
```

- 出典は `nttKessanSource` を再利用する。URL が既存10件の1件目と同一のため、`SourceList` の URL 重複排除でリンク数は10件のまま。
- ラベルも既存と同じ `2026年度 第2四半期 決算短信` になるため、既存テストの `getAllByRole("link", { name: nttKessanSource.label })` が1件のまま通る。
- `ntt.ts` から `ntt-segments.ts` への一方向依存。循環参照なし。

### 3.3 出典の扱い

- `EarningsSummaryView` の `SourceList` に `nttSegmentCompositionView.source` を追加する。
- URL 重複排除により表示は10リンクのまま。新しい出典ラベル・取得日は増やさない。
- キャプションには出典名・URL・取得日を出さず、`（6）セグメント情報に基づく` のみ。

---

## 4. コンポーネント設計

### 4.1 新規 `components/metric-chart/segment-band-chart.tsx`

```ts
type SegmentBandChartProps = {
  composition: SegmentCompositionView;
};
```

責務:
- 受け取った view model を描画するだけ。割合計算・検証はしない。
- `figure` / `h3` / 期間表示 / 帯2本 / 凡例 / 照合行 / `figcaption` / 視覚的に隠した `table` を出力する。
- 既存の `FcfChart` と同じ「カード内に figure、キャプション、隠しテーブル」の構造。

DOM 構造（要点）:

```text
<figure class=figure>
  <h3 class=title>セグメント構成比</h3>
  <p class=period>2026年度 第2四半期（中間期累計）</p>
  <div class=bands role="img" aria-label="...">
    <div class=bandRow>
      <span class=bandLabel>営業収益</span>
      <div class=track>
        <span class="segment segmentIct" style="flex-grow:42.5;flex-basis:0">
          <span class="inlineLabel">総合ICT</span>
        </span>
        ... 4つ ...
      </div>
    </div>
    <div class=bandRow> ... 営業利益 ... </div>
  </div>
  <ul class=legend aria-label="セグメント凡例"> ... 4項目 ... </ul>
  <p class=reconciliation>セグメント利益合計 843,968 − セグメント間取引消去 13,895 ＝ 連結営業利益 830,073（百万円）</p>
  <figcaption class=caption>...</figcaption>
  <div class=visuallyHidden>
    <table>
      <caption>セグメント構成比（2026年度第2四半期・中間期累計）</caption>
      <thead><tr><th>セグメント</th><th>営業収益</th><th>構成比</th><th>営業利益</th><th>構成比</th></tr></thead>
      <tbody>4行</tbody>
      <tfoot>合計行＋注記</tfoot>
    </table>
  </div>
</figure>
```

アクセシビリティ:
- `.bands` に `role="img"` を1つだけ付け、`aria-label` に両帯の全セグメント名・金額・構成比・分母・消去の注記を含める。これにより `getAllByRole("img")` の増分は +1（+2ではない）。
- 帯の子要素は `role="img"` により支援技術上は presentational になるため、データは直後の隠しテーブルと凡例で保証する。
- 隠しテーブルは `aria-hidden` にしない。`caption` で名前を付ける。
- 凡例は `ul` + `aria-label="セグメント凡例"`。色だけでなく名前と数値をテキストで持つ。
- スクロールする `region` は作らない（横スクロール不要の設計）。`tabIndex` も付けない。
- 帯内ラベルは装飾ではなく内容の一部だが、`role="img"` の子になるため読み上げは `aria-label` と表に委ねる。

### 4.2 新規 `components/metric-chart/segment-band-chart.module.css`

- `.figure` / `.title` / `.caption` / `.visuallyHidden` は `fcf-chart.module.css` と同等の定義をこのモジュール内に持つ（CSS Modules のため共有クラスは使わない。共通化は今回の範囲外）。
- `.bands`、`.bandRow`、`.bandLabel`、`.track`、`.segment`、`.inlineLabel`、`.legend`、`.legendItem`、`.swatch`、`.reconciliation` を定義。
- セグメント色は `app/globals.css` の `--segment-*` を参照。
- メディアクエリ:
  - `@media (max-width: 719px)`: `.inlineLabelLow { display: none; }`（10%未満のラベルを隠す）
  - `@media (max-width: 480px)`: `.bandRow` を縦積み、`.track` 36px、`.inlineLabel { display:none; }`、`.legend` 1列、`.figure` padding `var(--space-4)`
  - `@media (forced-colors: active)`: セグメント境界と凡例スウォッチのパターン
- `@container` は使わない（カード幅はページレイアウトで決まるためメディアクエリで十分）。

### 4.3 `components/earnings-summary/earnings-summary.tsx` の変更

- import 追加: `SegmentBandChart`、`nttSegmentCompositionView`。
- `<FcfChart series={fcfSeries} />` の直後に `<SegmentBandChart composition={nttSegmentCompositionView} />`。
- `SourceList` の配列に `nttSegmentCompositionView.source` を追加。
- 説明文を更新:
  - 現在: `主要4指標の2024年度Q1〜2026年度Q2までの四半期単独値を、四半期ごとに並べています。2026年度はQ2まで公表済みです。`
  - 変更: `主要4指標の2024年度Q1〜2026年度Q2までの四半期単独値と、2026年度第2四半期（中間期累計）のセグメント構成比を表示しています。2026年度はQ2まで公表済みです。`

---

## 5. 変更・新規ファイル一覧

| 種別 | パス | 内容 |
|---|---|---|
| 新規 | `lib/data/segment-composition.ts` | Zod スキーマ、最大剰余法、view model 生成 |
| 新規 | `lib/data/companies/ntt-segments.ts` | NTTのセグメント実データ、`nttSegmentCompositionView` |
| 新規 | `components/metric-chart/segment-band-chart.tsx` | 帯グラフ2本のコンポーネント |
| 新規 | `components/metric-chart/segment-band-chart.module.css` | 帯・凡例・レスポンシブ・forced-colors |
| 新規 | `tests/unit/segment-composition.test.ts` | スキーマ・割合・丸めの単体テスト |
| 新規 | `tests/unit/ntt-segments.test.ts` | NTT実データの検証 |
| 新規 | `tests/components/segment-band-chart.test.tsx` | コンポーネント描画・a11y |
| 変更 | `components/earnings-summary/earnings-summary.tsx` | FCF直後に配置、出典追加、説明文更新 |
| 変更 | `tests/components/earnings-summary.test.tsx` | h3/table/img/caption の件数更新、順序・出典・キャプション検証 |
| 変更 | `app/globals.css` | `--segment-ict` / `--segment-global` / `--segment-regional` / `--segment-other` を追加 |
| 変更 | `openspec/specs/irinfo/spec.md` | Data Sources / Data Flow / Component Tree / Requirements を同期 |

変更しないもの:
- `components/metric-chart/fcf-chart.tsx` / `fcf-chart.module.css`（既存チャートは触らない）
- `lib/data/companies/ntt.ts`（`nttKessanSource` を再利用するだけ）
- `lib/data/companies/ntt-quarterly.ts`
- `components/source-citation/source-list.tsx`

---

## 6. TDDテストケース一覧

### 6.1 `tests/unit/segment-composition.test.ts`（新規）

1. 正しい NTT データを `segmentCompositionSchema.parse` が受け付け、4セグメントを固定順で返す。
2. `segments` の `revenue` 合計が `totals.revenue` と一致しない場合、検証が失敗する（例: その他を495,185に変える）。
3. `segments` の `operatingIncome` 合計が `totals.segmentProfit` と一致しない場合、検証が失敗する。
4. `totals.segmentProfit + totals.elimination !== totals.operatingIncome` の場合、検証が失敗する。
5. `key` の重複、欠落、順序違いを拒否する。
6. 非整数値、`NaN`、`Infinity` を拒否する。
7. `calculateSegmentShares` が営業収益の `tenths` を `[425, 342, 166, 67]`、`percent` を `[42.5, 34.2, 16.6, 6.7]` にし、合計 `1000` にする。
8. 営業利益の `tenths` を `[571, 171, 223, 35]`、`percent` を `[57.1, 17.1, 22.3, 3.5]` にし、合計 `1000` にする。
9. 営業利益の分母が `830_073` ではなく `843_968` であることを、`bands[1].total` と `rawPercent` で確認する。
10. 最大剰余法の合成ケース: 値 `[1, 1, 1]`・合計 `3` で `[33.3, 33.3, 33.4]` になる（単純切り捨ての `33.3×3` にならない）。
11. 同率の剰余は固定順で先のセグメントに配分される（順序を入れ替えても結果が変わらない）。
12. 値の合計が `0` 以下、または負値を含む場合、`calculateSegmentShares` が例外を投げる。
13. `buildSegmentComposition` の `bands[0].label === "営業収益"`、`bands[1].label === "営業利益"`、`source.url === nttKessanSource.url`。
14. `formatPercent(share.percent)` が `"42.5%"`、`"100.0%"`、`"0.0%"` を返す（既存フォーマッタの利用確認）。

### 6.2 `tests/unit/ntt-segments.test.ts`（新規）

1. `nttSegmentComposition` が `segmentCompositionSchema.parse` を通る。
2. 4セグメントの `revenue` が 3,131,242 / 2,514,919 / 1,220,807 / 495,186 と一致する。
3. 4セグメントの `operatingIncome` が 482,052 / 144,167 / 188,247 / 29,502 と一致する。
4. `totals` が revenue 7,362,154 / segmentProfit 843,968 / elimination -13,895 / operatingIncome 830,073 と一致する。
5. `periodId === "fy2026-q2"`、`unit === "百万円"`、`source.url === nttKessanSource.url`。
6. `nttSegmentCompositionView.bands[0].shares` と `bands[1].shares` の表示値が 1.3 節の表と一致する。

### 6.3 `tests/components/segment-band-chart.test.tsx`（新規）

1. h3 `セグメント構成比` が1つ表示される。
2. 帯が2本あり、ラベル `営業収益` / `営業利益` が表示される。
3. 各帯にセグメント要素が4つ、合計8つ描画される。
4. 各セグメントの `flex-grow` が `percent` と一致し、各帯の合計が `100` になる。
5. 凡例に4セグメント名と、各項目の `収益 42.5%` / `利益 57.1%` 相当の両方の数値が表示される。
6. 隠しテーブルが1つ、`caption` に `セグメント構成比` を含み、ヘッダー5列、本体4行、合計行を持つ。
7. テーブルに `3,131,242百万円`、`42.5%`、`482,052百万円`、`57.1%` が表示される。
8. `role="img"` が1つで、`aria-label` に `営業収益`、`営業利益`、`42.5%`、`57.1%`、`843,968`、`13,895`、`830,073` が含まれる。
9. `figcaption` に `単位: 百万円`、`セグメント利益合計`、`843,968`、`△13,895`、`830,073`、`小数第1位`、`（6）セグメント情報に基づく` が含まれ、`決算短信` / `https://` / `2026-11-26` を含まない。
10. 照合行に `セグメント利益合計 843,968`、`13,895`、`連結営業利益 830,073` が含まれる。
11. `role="region"` とスクロール案内が存在しない。
12. 0%のセグメントを含む合成データでも、帯のセグメント数は4で、凡例・表に `0.0%` が残る（描画のみ。データ計算の0%許容は 6.1-12 と対）。

### 6.4 `tests/components/earnings-summary.test.tsx`（変更）

1. h3 の並びを `["営業収益", "営業利益", "当社に帰属する四半期利益", "フリーキャッシュフロー", "セグメント構成比"]` に更新。
2. `getAllByRole("table")` を `4` → `5` に更新。
3. `getAllByRole("img")` を `4` → `5` に更新。
4. `figcaption` の件数を `4` → `5` に更新。
5. 最初の4キャプションに対する「`単位: 百万円`」「`累計値の差し引き`」のループを、5番目を除外するか、5番目は別アサーションに分離する（セグメントは差し引き算出ではないため）。
6. 5番目のキャプションに `セグメント利益合計`、`843,968`、`△13,895`、`830,073`、`（6）セグメント情報に基づく` が含まれ、`決算短信` / `https://` / `2026-11-26` を含まないことを確認。
7. `FcfChart` の figure の直後に `SegmentBandChart` の figure があることを DOM 順で確認（例: `compareDocumentPosition` または h3 の順序）。
8. 出典リンクは引き続き10件、URL は一意、`nttKessanSource.label` のリンクは1件。
9. セクション説明文に `セグメント構成比` が含まれる（説明文更新の確認）。
10. 480px 以下の表示を直接テストするのは jsdom では困難なため、CSS のメディアクエリは実装後のスクリーンショット確認に回す（テストではクラス名の存在のみ確認）。

### 6.5 既存テストへの影響

- `tests/components/fcf-chart.test.tsx`: 変更なし。
- `tests/components/metric-chart.test.tsx`: 変更なし（`QuarterlyChart` のみ）。
- `tests/unit/ntt-data.test.ts`: 変更なし（`nttEarningsSummary` は触らない）。
- `tests/components/company-page.test.tsx`: 見出し・セクション数に依存していれば確認し、必要なら h3 件数のみ更新。

---

## 7. 実装手順（ステップ分割）

### Step 0: ベースライン確認
- `npm test` と `npm run typecheck` が緑であることを確認。
- `app/globals.css` の Rim トークンと `fcf-chart.module.css` のカード定義を再確認。

### Step 1: データ層の Red
- `tests/unit/segment-composition.test.ts` を作成。
- `npx vitest run tests/unit/segment-composition.test.ts` で失敗を確認（モジュール未作成）。

### Step 2: データ層の Green
- `lib/data/segment-composition.ts` を実装。
- スキーマ検証、整数演算の最大剰余法、view model 生成を実装。
- テストを緑にする。

### Step 3: NTT実データ
- `tests/unit/ntt-segments.test.ts` を作成（Red）。
- `lib/data/companies/ntt-segments.ts` を実装（Green）。
- `nttKessanSource` の再利用と、`SourceList` の重複排除を確認。

### Step 4: コンポーネントの Red
- `tests/components/segment-band-chart.test.tsx` を作成。
- まだコンポーネントがないため失敗を確認。

### Step 5: コンポーネントの Green
- `components/metric-chart/segment-band-chart.tsx` と `.module.css` を実装。
- `app/globals.css` に `--segment-*` を追加。
- 帯の flex-grow、凡例、照合行、キャプション、隠しテーブル、`role="img"` を実装。
- テストを緑にする。

### Step 6: 決算概要への統合
- `components/earnings-summary/earnings-summary.tsx` に配置と出典追加、説明文更新。
- `tests/components/earnings-summary.test.tsx` を更新。
- `npx vitest run tests/components/earnings-summary.test.tsx` を緑にする。

### Step 7: 仕様書の同期
- `openspec/specs/irinfo/spec.md` を更新:
  - 冒頭の概要にセグメント構成比を追加。
  - Data Sources に `segment-composition.ts` / `ntt-segments.ts` と実データ表を追加。
  - Data Flow に「検証 → 最大剰余法 → 描画」の3ステップを追加。
  - Component Tree の `EarningsSummaryView` に `SegmentBandChart ×1` を追加。
  - R3 の h3 列挙を5件に更新し、帯グラフの WHEN/THEN を追加。
  - R4 に `role="img"` の要約、隠しテーブル、色以外の識別、480px の折り返しを追加。

### Step 8: 検証ゲート
- `npm test`
- `npm run typecheck`
- `npm run build`
- ブラウザで `/companies/ntt` を 1280px / 768px / 375px で確認:
  - 帯がカード内に収まり、横スクロール・はみ出しがない。
  - 375px で帯ラベルが上に移動し、凡例が1列で読める。
  - 768px で `その他` の帯内ラベルが消え、凡例で補える。
  - 1280px で4セグメント名が帯内に収まる。
  - 帯2の照合行とキャプションが読める。
- `impeccable detect --json --changed` を1回実行し、指摘を確認。
- コントラストを再確認（白文字 / 各セグメント色）。
- コミットは明示指示がある場合のみ。

---

## 8. 未決事項・リスク

### 8.1 未決事項（実装前に確認したい点）

1. **「営業利益」帯の正式名称**: 表示は `営業利益` とし、分母がセグメント利益合計であることは注記で補う方針。`営業利益（セグメント利益）` に変えるかは、既存ページの用語統一を見て最終判断。
2. **帯内ラベルの表示閾値**: ≥720px で4件すべて表示する案。`その他` 6.7% が約40〜45px になるため、10px フォントで収まるか実機確認。収まらない場合は `その他` だけ凡例に委ねる。
3. **凡例の数値表記**: `収益 42.5% / 利益 57.1%` の1行表記か、2行表記か。320px での折り返しを見て決める。
4. **`△` 表記**: キャプションで `△13,895` を使うか、`13,895（控除）` と書くか。会計文書の慣例に合わせるが、読み上げテキストは「控除」と補う。
5. **0%セグメントの帯描画**: 今回のデータにはないが、将来0%が出た場合に幅0の要素を残すか、描画をスキップして凡例・表だけ残すか。計画では「要素は残すが幅0、凡例・表には0.0%」とする。

### 8.2 リスクと対策

| リスク | 影響 | 対策 |
|---|---|---|
| 決算短信のセグメント利益合計が 843,968 と一致しない | スキーマ検証で fail-fast し、ページが表示できない | 実装前に PDF の「(6)セグメント情報」を再確認。`superRefine` のエラーメッセージに不一致値を出す |
| 消去 △13,895 の符号・文言の誤り | 照合行が誤解を招く | `segmentProfit + elimination === operatingIncome` をスキーマで強制。表示は「差し引く」と明記 |
| 最大剰余法の実装ミス | 合計が99.9% / 100.1% になる | 整数演算（`v * 1000`）と、`tenths` 合計1000の不変条件テストを全ケースで実施 |
| 帯の flex-grow と表示%のズレ | 見た目の幅が数値と微妙に違う | 数値は凡例・表を正とし、帯は比例配分。サブピクセル差は許容 |
| モバイルで凡例がはみ出す | 横スクロール発生 | ≤480px は1列、`overflow-wrap: anywhere`、`min-width: 0`、375px/320px で確認 |
| 色覚多様性でコバルトとティールが近い | セグメントの区別が難しい | 帯内ラベル（広い画面）＋凡例＋表＋forced-colors の境界パターンで冗長化 |
| `role="img"` の子要素が読み上げられない | 帯内ラベルが支援技術に届かない | `aria-label` に全値を含め、隠しテーブルと凡例を別に持つ |
| 既存テストのキャプション一括ループが壊れる | テスト失敗 | 5番目を別アサーションに分離し、最初の4件のみ「累計値の差し引き」を要求 |
| 出典が11件に増える | 既存テストの10件期待が壊れる | `nttKessanSource` を再利用し、URL 重複排除で10件のままにする |
| 仕様書の更新漏れ | 実装と仕様の乖離 | Step 7 を独立させ、Data Sources / Data Flow / Component Tree / Requirements の4箇所をチェックリスト化 |

### 8.3 完了条件

- `npm test` / `npm run typecheck` / `npm run build` が緑。
- 1280px / 768px / 375px で横はみ出しがなく、帯・ラベル・凡例・注記が読める。
- 2本の帯の構成比が小数第1位で合計100.0%。
- 帯2の分母が843,968で、消去△13,895と連結830,073の照合が表示されている。
- 出典リンクが10件のまま、URL重複なし。
- `openspec/specs/irinfo/spec.md` が実装と一致。
