# 各社IR情報 四半期決算ページ 実装プラン

## 1. 目的とスコープ

### 目的
各社のIR情報のうち、**四半期決算プレゼンテーション(決算説明会資料)の内容**と**決算概要(主要財務数値・前年同期比・通期見通し)**を、1ページで把握できるWebページを実装する。最終的に Vercel へデプロイする。

### 最初の対象
- 最初の実データは **NTT(日本電信電話株式会社)** の四半期決算情報とする。
- 対象四半期・会計年度は実装開始時に確定する(本プランでは特定の期を固定しない)。

### スコープ内
- 企業ごとの決算概要(売上高・営業利益・当期純利益・EPS・セグメント情報・通期見通し等)の表示。
- 四半期決算プレゼンテーション資料へのリンク一覧と、資料の要点(サマリ)の表示。
- データは公式IR資料を出典とし、出典URL・資料種別・取得日を保持する。
- 1社(NTT)を縦に深く作り、複数社へ拡張可能なデータモデルにする。
- Vercel への本番デプロイとプレビューデプロイ。

### スコープ外
- Webクロールによる自動収集・スクレイピングの本番運用(初期は手動投入)。
- 株価・投資判断・予測の生成(IR資料に書かれた見通しの転記のみ)。
- ログイン・課金・ユーザー投稿。
- 数値・実績・住所等の捏造。**公式IR資料に存在しない事実は書かない。**

### 完了条件(Definition of Done)
- NTT の決算概要と四半期プレゼン資料が1ページで閲覧できる。
- すべての数値に出典(公式IR資料URL)と取得日がある。
- 型チェック・lint・テスト・デザイン3チェッカーが通る。
- Vercel 本番URLで表示・リンク・レスポンシブ・アクセシビリティが確認できる。

---

## 2. 技術選定と構成(Vercel前提)

### 技術スタック
| 領域 | 選定 | 理由 |
|---|---|---|
| フレームワーク | Next.js (App Router) + React + TypeScript | Vercel との親和性、SSG/ISR、Metadata API |
| スタイリング | CSS Modules または Tailwind CSS(design スキルの `system.css` を土台に可) | 1システム主義でトークン管理 |
| データ | リポジトリ内の型付き JSON / TS データ + Zod スキーマ | 静的生成、レビュー可能、監査可能 |
| バリデーション | Zod | 実行時 fail fast。数値欠落・型不一致を検出 |
| 単体/結合テスト | Vitest + React Testing Library | 高速な Red/Green |
| E2E/表示検証 | Playwright | Vercel プレビュー/ローカルで実ブラウザ検証 |
| 型チェック | `tsc --noEmit` | 型レベルテストを含む |
| Lint/Format | ESLint + Prettier | 品質ゲート |
| グラフ | 軽量なチャート(Recharts 等)を必要最小限 | 数値の誤読を避ける。重いWebGLは使わない |
| デプロイ | Vercel(Production / Preview) | 前提環境 |

### レンダリング方針
- 企業ページ・四半期ページは **SSG(静的生成)** を基本とし、データ更新時のみ再生成(ISR または再デプロイ)。
- 動的APIは初期不要。データはビルド時に検証する。
- PDFは自前ホストせず、公式IR資料のURLへリンクする(著作権・最新性の観点)。

### ディレクトリ構成(案)
```
app/
  layout.tsx
  page.tsx                      # 企業一覧(初期はNTTのみ)
  companies/[slug]/page.tsx     # 決算概要 + プレゼン一覧
  companies/[slug]/[period]/page.tsx  # 四半期詳細(任意)
components/
  earnings-summary/
  presentation-list/
  financial-table/
  source-citation/
lib/
  data/schema.ts                # Zod + 型定義
  data/companies/ntt.ts         # NTT実データ
  format/number.ts              # 金額・%・前年比の整形
  validation/                   # データ検証
tests/
  unit/
  e2e/
shared_plan/
  implementation-plan.md
```

### Vercel 設定
- `main` ブランチ → Production、PR → Preview Deployment。
- 環境変数は公開情報のみ。シークレットは置かない。
- ビルド時に `typecheck`・`lint`・`test` を実行する(または CI で先行実行)。
- 将来のデータ自動更新に備え、Vercel Cron / ISR を拡張ポイントとして残す。

---

## 3. データモデルとNTT実データ投入手順

### データモデル(型の要点)
```ts
type Company = {
  slug: string;            // "ntt"
  name: string;            // 正式社名
  ticker?: string;
  officialIrUrl: string;   // 公式IRページ
  updatedAt: string;       // ISO日付
};

type FiscalPeriod = {
  id: string;              // "fy2025-q2" 等
  fiscalYear: number;
  quarter: 1 | 2 | 3 | 4;
  label: string;           // 表示用
  isCumulative: boolean;   // 累計か単独四半期か
};

type FinancialMetric = {
  key: "revenue" | "operatingIncome" | "netIncome" | "eps" | string;
  label: string;
  value: number | null;    // 未確定は null
  unit: "百万円" | "億円" | "円" | "%";
  yoyPercent?: number | null;
  sourceUrl: string;       // 公式IR資料URL
};

type EarningsSummary = {
  period: FiscalPeriod;
  metrics: FinancialMetric[];
  segments?: { name: string; revenue?: number | null; operatingIncome?: number | null }[];
  guidance?: { label: string; value: number | null; unit: string; sourceUrl: string };
  sources: SourceRef[];
};

type Presentation = {
  id: string;
  title: string;
  publishedAt: string;
  period: FiscalPeriod;
  documentUrl: string;     // 公式PDF/資料URL
  summaryPoints: string[]; // 公式資料に書かれた要点のみ
  sources: SourceRef[];
};

type SourceRef = {
  label: string;
  url: string;
  retrievedAt: string;     // 取得日
  docType: "決算短信" | "決算説明資料" | "その他";
};
```

### バリデーション方針
- Zod で必須項目・URL形式・数値の整合性を検証し、**不正データはビルド時に fail fast**。
- `value: null` は「未確定」を意味し、UI では「実装時に公式IR資料で確認」と表示する。
- 出典URLと取得日が欠けたデータは投入不可。

### NTT実データ投入手順
1. NTT 公式IRページから対象四半期の**決算短信**と**決算説明資料**のURLを取得する。
2. 対象四半期・会計年度を確定し、`FiscalPeriod` を作成する。
3. 決算概要の各指標(売上高、営業利益、当期純利益、EPS、セグメント、通期見通し)を公式資料から転記する。
   - 転記できない・資料間で未確定の数値は **`null` とし、UI/計画上は「実装時に公式IR資料で確認」** と明記する。推測値は入れない。
4. プレゼン資料のタイトル・公開日・要点(公式スライドに記載の範囲)を登録する。
5. すべての数値・要点に `sourceUrl` と `retrievedAt` を付与する。
6. Zod スキーマで検証し、単体テストで NTT データの必須項目と出典を固定する。
7. データ更新は1コミット1資料を原則とし、差分レビュー可能にする。

> 注: 本プラン作成時点では Web 調査を行っていないため、NTT の具体的な数値は記載しない。確定値は実装時に公式IR資料で確認する。

---

## 4. TDDの進め方(tddスキルに沿う)

### 原則
- **設計の議論 → テストリスト合意 → 1テストずつ Red/Green/Refactor** の順で進める。
- コードを書く前に、データモデル・不正状態・エラー時の振る舞いを議論して合意する。
- 検証は「可能な限り型で、ダメなら実行時に fail fast」。

### テストリスト(初期案)
正常系:
- NTT の `Company` が必須項目と公式IR URL を持つ。
- `EarningsSummary` が対象四半期の主要指標を返す。
- 金額が指定単位(百万円/億円)で正しく整形される。
- 前年同期比(%)が正しく計算・表示される。
- プレゼン一覧が公開日降順で並ぶ。
- 出典リンクと取得日が表示される。

境界値・空:
- 指標が `null`(未確定)のとき「実装時に公式IR資料で確認」を表示する。
- セグメントが0件でもページが壊れない。
- プレゼンが0件のとき空状態を表示する。

異常系:
- 出典URL欠落・不正URLは Zod 検証で失敗する。
- 数値と単位の不整合はビルド時に失敗する。
- 外部リンク切れを想定し、リンクに `rel="noopener noreferrer"` を付ける。

型レベル:
- 必須フィールド欠落のデータ投入が `@ts-expect-error` で型エラーになる。
- `quarter` に 5 など範囲外を入れると型エラーになる。

### Red / Green / Refactor
- リスト先頭の1件だけを実装し、**必ず失敗を確認(Red)** してから最小実装(Green)。
- 2件目の同種テストで三角測量し、仮実装を一般化する。
- 各サイクルで `test` → `typecheck` → `lint` → `format` を通す。
- Red(テスト追加)、Green(実装)、Refactor を別コミットに分ける。

### 運用(AGENTS.md 準拠)
- テストの**実装**は実装担当に委譲し、**実行・検証ゲートは Orchestrator が実施**する。
- 実装差分と委譲指示の一致を確認してからゲートを通す。
- 設計判断は ADR(1決定1ファイル)に記録し、仕様書 `openspec/specs/irinfo/spec.md` と同期する。

---

## 5. デザインの進め方(designスキルに沿う)

`design` スキル(design-taste-frontend / hallmark / impeccable の併用)のフェーズに従う。

### フェーズ0: Pre-flight
- フレームワーク・既存トークン・`PRODUCT.md` / `DESIGN.md` を確認する。
- ページ種別を分類する(IRデータを見せるデータプロダクト。taste 分類では `software` または `tech` を preflight で決定)。
- 実素材を確認する: 公式IR資料PDF・実数値・企業ロゴ等。**数値や事実を発明しない**(hallmark の Floor)。

### フェーズ1: 方向付け
- hallmark の `theme.mjs deal` でテーマ候補を3つ取得し、IR情報に合う素材を1つ選ぶ。
- taste の `start.mjs deal --page <種別>` でパレットとフォントペアを取得し、`assets/layout/deal.mjs` でヒーローレイアウトを決定。
- 食い違いは hallmark テーマを土台に taste トークンで補正し、決定を記録。
- ページの仕事を起点に構成を決める: 主アクションは「対象四半期の決算概要を読む」「公式資料を開く」。

### フェーズ2: 構築
- taste の `starter.html` / `system.css` を土台に、1画面1セクション・左右エッジ均等・固定ナビで組む。
- **ヒーローを単独で作り、レンダリングしてレビューしてから残りを作る**。
- 実素材を使う: 公式資料へのリンク、実数値、企業ロゴ。プレースホルダの灰色ボックスで済ませない。
- 演出は控えめに。IR情報は信頼性が主目的のため、シェーダ/WebGL は使わず、写真・タイポグラフィ・表・余白で構成する。
- コピーは平易に。捏造した実績・数値を置かない。

### フェーズ3: 検証(3チェッカー必須)
1. taste: `consistency.mjs` と `gate.mjs`(finish gate)。
2. hallmark: `sloplint.mjs --render` で複数幅レンダリング確認。
3. impeccable: 62規則スキャン(`npx impeccable detect` または目視+コード)。
- Floor(コントラスト、フォーカス、reduced motion、捏造、モバイル崩れ)と P0 は出荷不可。最大3ラウンド修正。

### フェーズ4: レビューと仕上げ
- impeccable の `critique` で弱点を順位付け、`audit` で a11y/性能/テーマ/レスポンシブを確認。
- `typeset` / `layout` / `colorize` / `distill` をセクション単位で適用。
- `polish` で最終パス。可能なら fresh-eyes レビューを実施。
- 採用したテーマ・パレット・レイアウト・ゲート上書き理由を CSS コメントまたは設計ドキュメントに記録。

### デザイン上の必須要件
- 数値表は見出し・単位・出典が明確で、色だけに依存しない。
- 未確定値は「実装時に公式IR資料で確認」と明示し、誤読を防ぐ。
- キーボード操作、フォーカス可視、十分なコントラスト、`prefers-reduced-motion` 対応。

---

## 6. テクニカルキーポイント

- **静的生成 + ビルド時検証**: データを Zod で検証し、不正ならビルド失敗。Vercel のデプロイで品質を担保。
- **出典の第一級化**: すべての数値・要点に `sourceUrl` と `retrievedAt` を持たせ、UI に表示する。監査可能性を優先。
- **未確定値の扱い**: `null` を許容し、表示は「実装時に公式IR資料で確認」。0 と未確定を混同しない。
- **単位・数値整形**: 百万円/億円/円/%、前年比の符号を一貫させる。丸め規則をテストで固定。
- **表のアクセシビリティ**: `<table>` の見出しセル、`scope`、キャプション、読み上げ順を確保。
- **リンク安全性**: 外部PDFは `target="_blank"` + `rel="noopener noreferrer"`。リンク切れ検知は将来の拡張。
- **パフォーマンス**: グラフは必要最小限、画像最適化、フォントはサブセット。Lighthouse をデプロイ前に確認。
- **SEO/Metadata**: 企業名・四半期・「決算概要」を含む title/description、OG画像、構造化データ(可能な範囲)。
- **エラー処理**: データ欠落時もページ全体を落とさず、セクション単位でフォールバック表示。
- **拡張性**: 企業追加は `lib/data/companies/<slug>.ts` の追加とルーティングで完結。複数社一覧へ拡張可能。
- **セキュリティ**: 公開情報のみ。シークレット・個人情報を扱わない。環境変数に秘匿値を持たせない。
- **将来の自動更新**: IRページの取得を自動化する場合も、必ず出典・取得日・検証を通す。初期は手動投入を維持。

---

## 7. 実装ステップ

1. **リポジトリ基盤**: Next.js + TypeScript + Vitest + Playwright + ESLint/Prettier をセットアップ。Vercel プロジェクトを接続。
2. **データモデル設計の合意**: 型・Zod スキーマ・不正状態・未確定値の扱いを議論し、ADR に記録。
3. **テストリスト作成と合意**: 本プラン4章のリストを確定し、チェックリスト化。
4. **TDD: スキーマと整形**
   - Red: スキーマ検証・数値整形・前年比のテストを1件ずつ追加。
   - Green: 最小実装 → 三角測量で一般化。
   - Refactor: 命名・重複整理。
5. **TDD: NTT データ投入**
   - 公式IR資料から決算短信・説明資料のURLと数値を取得。
   - 未確定値は `null` + 「実装時に公式IR資料で確認」。
   - 出典・取得日を付与し、テストで固定。
6. **TDD: UI コンポーネント**
   - 決算概要、指標カード、財務表、セグメント、プレゼン一覧、出典表示、空状態を1つずつ Red/Green。
7. **デザイン フェーズ0〜2**: preflight → 方向付け → ヒーロー単独構築 → ページ全体構築。
8. **デザイン フェーズ3**: taste / hallmark / impeccable の3チェッカーを実行し、Floor/P0 を修正。
9. **E2E とアクセシビリティ**: Playwright で表示・リンク・レスポンシブ・キーボード操作を検証。
10. **仕上げ**: impeccable の critique/audit/polish、Lighthouse 確認、メタデータ整備。
11. **仕様書同期**: `openspec/specs/irinfo/spec.md` を実装に合わせて更新。
12. **Vercel デプロイ**: Preview で確認 → Production へ昇格。本番URLで最終確認。

> 各ステップは検証ゲート(`typecheck` / `lint` / `test` / デザインチェッカー)を通してから次へ進む。NTT の未確定の数値は「実装時に公式IR資料で確認」とする。
