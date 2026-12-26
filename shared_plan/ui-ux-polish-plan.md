# IR情報 全体のUI・UXブラッシュアップ実装計画

調査基準は ca273f7。今回の成果物はこの計画のみ。以下のチェック項目は次の実装担当者向け。実装時も tdd と frontend-design の両スキルを使う。

## 1. 何を良くするか

決算を読む人が「どの会社の、いつの、何の数値か」を見失わず、一覧 → 個社 → 各社比較 → 根拠資料を往復できることを目標にする。スマホでは読み順と押しやすさ、PCでは同じ位置で数値を見比べられることを優先する。既存の明るい紙面、濃紺の文字、細い罫線、コバルトの操作色を引き継ぐ。以下の寸法と文言は実装案。現行仕様を守りつつ実測で調整する。

| 優先 | 観測した状態 | 変更後に確認する結果 |
| --- | --- | --- |
| P1 一覧 | 390×844の初期表示で上部説明と会社ごとの大きな青いボタンが場所を取り、3社目の途中まで見える | 比較への入口を独立させ、会社名・コード・期を縦に走査できる。同条件で4社目の社名まで見えることを目安にする |
| P1 個社 | 楽天390pxでは上の移動リンクが2段。サマリーの長い帰属利益名が金額のすぐ横で折り返す | 金額の右端が揃い、長い名称・負号・単位・前年比が混ざらない。目次から目的の図へ直接移動できる |
| P1 比較 | 1440pxで選択操作とタブが縦積み、凡例が3社＋1社。768pxで右端の期間が初期表示外。390pxでは指標名が指数説明の後に来る | 指標名と尺度が図の直前に並ぶ。PCは凡例を均等配置し、タブレットで図の続きに気づきキーボードでも到達できる |
| P2 詳細全体 | コード上、図種ごとに見出し、操作列、補足、出典のスタイルが分散 | 同種の操作が同じ見た目と順序になり、財務上の注意事項と出典を見つけられる |

既存の .next ビルドをChromiumで確認した範囲は上記3画面の初期表示。全社の下部や操作後の見え方は実装時に再確認する。現時点で未検証の状態を不具合と断定しない。

対象は /、/companies/ntt・rakuten・kddi・softbank、/compare。新機能（お気に入り、保存、指標追加、テーマ切替等）、新規API、財務値・計算・対象期・出典の変更は含めない。新規ライブラリ、外部フォント、画像素材は不要。過去の shared_plan は背景資料。現行動作の判断には最新の仕様とコードを使う。

## 2. 着手手順とTDDの進め方

- [ ] git status --short、git rev-parse --short HEAD を記録。既存の AGENTS.md 差分、PNG、mobile-ma-review/ を編集・ステージしない。
- [ ] AGENTS.md、~/.codex/skills/tdd/SKILL.md、~/.codex/skills/frontend-design/SKILL.md と references/anti-slop.md、openspec/config.yaml、openspec/specs/irinfo/spec.md を読む。特に「共通指標の4期MA比較」、R1、R4、各社固有要件を確認。
- [ ] コードを書く前に node_modules/next/dist/docs/01-app/01-getting-started/ の 03-layouts-and-pages.md、05-server-and-client-components.md、11-css.md を読む。package.json と .husky/、CIも再確認。
- [ ] pnpm run typecheck と pnpm test で開始時の失敗を記録。pnpm dev で起動し、下記QA表に沿って変更前を撮る。画像は /tmp 配下の専用ディレクトリに保存。比較条件はブラウザ、幅、高さ、ズーム、選択状態を揃える。
- [ ] 下のA〜Fを順番に進める。各段階で関係するファイルだけ読み、テスト1件 → 最小修正 → 整理 → 同じテストと関連テスト → 実画面確認 → 仕様同期を繰り返す。全画面のCSSやテストを先に一括変更しない。

**Red** は期待した利用結果の違いで落ちたことを確認する。例として比較画面で指標変更後に新しい見出しがなく、旧指標のままなら失敗するテストを書く。対象ファイルを絞る例は次の通り。

```sh
pnpm exec vitest run tests/components/ma-comparison.test.tsx -t '選択指標を見出しに反映'
pnpm exec vitest run tests/components/ma-comparison.test.tsx tests/unit/ma-comparison.test.ts
```

最初のコマンドの名前は追加するテスト名に合わせる。未検出、importエラー、モック不備はRedに数えない。**Green** では同じコマンドを通し、**Refactor** では重複が実在する場合だけ整理し再実行。既存テストで守られている仕様は回帰確認に使い、初めから通ったものをRedと報告しない。RTLの getByRole、within、fireEvent を既存テストに合わせて使う。CSSだけの変更は実ブラウザの変更前の寸法・画像を失敗例にして比較する。jsdomで文字の切れや座標を判定したり、CSSクラス文字列を成果として固定したりしない。

## 3. 実装手順

### A. 共通の読みやすさと操作状態

- [ ] app/globals.css の :root、.page、.pageHeader、.pageTitle、.pageLead、.section、.backLink、.compareLink と各 @media を先に一覧化。app/compare/panel.module.css の .page や .irDetail の上書きも確認。ホーム固有の圧縮には専用クラスを使い、同じ .pageHeader を使う個社に波及させない。
- [ ] 最大幅1120pxと既存の --space-* を利用。左右余白はスマホ16px、PC24pxを起点とする。関連要素は8〜12px、ブロック間は16〜24px、章の間は24〜32px。見出しはスマホ28〜32px、PC36〜40pxを目安にし、本文は原則16px、補足は14px前後。SVG軸は別仕様。日本語の長い見出しは自然に改行し、金額・符号・単位を一組で扱う。数値は tabular-nums と右揃え。
- [ ] 白い面はまとまった情報単位に使う。カード内の追加の影を抑え、罫線と余白で区切る。青い塗りはその場の主操作に絞る。企業色、セグメント色、増減の意味色を一括置換しない。
- [ ] リンク、summary、タブ、select、検索、チェックラベルで通常・hover・押下・選択・focus-visibleを比較。現行2pxのフォーカス線を維持し、overflow境界では内側に描く。タッチ主要操作は高さ44px目安。本文のコントラスト4.5対1、主要な操作境界3対1を確認。動きは既存の reduced-motion 対応を維持する。
- [ ] 3ページを一度確認。html/body の overflow-x: clip で隠れた要素も getBoundingClientRect() で左右端を調べる。はみ出しは親の min-width: 0、gridの minmax(0, 1fr)、折返しで解決する。

### B. 企業一覧をコンパクトな索引にする

対象は app/page.tsx、app/globals.css、tests/components/{kddi-page,rakuten-page,softbank-page}.test.tsx。全社共通の確認がなければ tests/components/home.test.tsx を追加。

- [ ] テストで companyPageEntries の各社を対応する listitem 内に限定し、名称、証券コード、期、個社href、リンクが1個であることを照合。比較リンクは一覧外に1個。別会社の期やhrefを使っても通る検証を避ける。
- [ ] h1「企業の決算を読む」を残し、説明を「最新の決算概要と各社の4期移動平均を確認できます。」程度に短縮。現行の固定点を描いた homeHeroArt と heroChartPoints を一緒に削除し、上部の空き列・固定高・不要CSSも除く。見出し「企業一覧」と件数を左、既存の「各社の4期MAを比較」を右に置き、狭ければ折り返す。
- [ ] PCは社名とコード／最新四半期／決算概要を見る → の列位置を全行で揃える。スマホは1段目に社名、2段目以降にコードと期、右に矢印。期が長ければ省略せず改行。行全体を1つの通常のa要素で操作可能にし、ul > li、h3、既存の会社名と期を含むアクセシブル名を維持。矢印は aria-hidden。入れ子リンクやliのonClickを作らない。
- [ ] Tabで会社ごとに1停止、Enterで正しい詳細へ、戻って比較へ進める。320pxで長い会社名も欠けず、390pxで変更前と見える社数を比較。表示件数・順番をハードコードしない。

### C. 個社の入口・目次・業績サマリー

対象は app/companies/[slug]/page.tsx、app/globals.css、components/section-nav/section-nav.tsx、components/earnings-summary/earnings-snapshot.{tsx,module.css}。tests/components/ の section-nav、company-page、rakuten-page、kddi-page、softbank-page を使う。

- [ ] 上部は「企業一覧に戻る」と比較リンクを同じ行の左右に配置。十分な幅がなければ自然に2段にする。社名を主見出し、期と決算概要を副行にし、h1は1つ。目次 → サマリー → 業績グラフの順を変えない。
- [ ] 4社の目次リンクごとにhrefの対象が一意であることを確認。条件付きの節を固定配列にしない。目次の高さを変えたら safe-area と scroll-margin-top、SectionNav の activationLine を合わせ、リンク遷移後に見出しが隠れないことを実測。端フェード、現在項目の下線と aria-current、手動横移動の優先、最下部の判定を維持。既存JSが正しければCSSのみ変更する。
- [ ] サマリーは dl の意味構造を維持。現在は各 .metric が独立したauto列。PCでは親で列幅を共有するgrid/subgrid等で金額と前年比の右端を揃える。520px以下は指標名を全幅の上段、金額と前年比を下段の左右に配置し、前年比の列位置を全行で揃える。金額は16〜18pxを起点にする。見出し横の「前年同期比」と値の対応も確認。
- [ ] 楽天の負の帰属利益と前年比欠測、NTTの累計、長い決算期を確認。テストは同じdtに対応するddで金額・矢印・欠測「—」を確認する。ゼロを欠測として扱わず、formatValue の百万円→億円換算を変更しない。個社グラフの百万円と混同しない。

### D. 業績グラフ・見解・出典を通して読みやすくする

- [ ] components/earnings-summary/earnings-summary.tsx で描画順を確認。components/metric-chart/ の quarterly-chart、fcf-chart、segment-band-chart、metric-chart、chart-view-tabs と earnings-summary/profit-waterfall-chart の各CSS Moduleを調べる。まず代表の四半期図1枚で「指標名 → 切替 → 凡例・図 → 補足・出典」の間隔と左端を決め、存在する要素だけ他の図にも適用。仕様上の注記位置や初期開閉は維持。
- [ ] chart-view-tabs.module.css は /compare でも使用。選択中は面・太さ・文字色を併用。長い調整後ラベルは途中で切らず折り返す。キー操作後に選択タブとフォーカスが一致し、対象の図、SVG説明、隠し表が更新され、隣の図のモードは維持されることを確認。固有タブの有無や名称は会社別のまま。
- [ ] 四半期図は480px以下で全幅、481〜719pxでは既存の局所スクロールを守る。FCFは実際のoverflow時のみ案内と操作を提供。利益要因の560px判定はfigureの内容幅。構成比の凡例、負の棒、ゼロ線、推計表記、最新期のラベルが欠けないこと。SVGを一律に縮小しない。use-chart-visibility、use-axis-transition、軸計算とアニメーションの発火条件は原則触らない。
- [ ] components/presentation-comparison/ は当期と前期の見出し、本文と資料リンクの対応を罫線・濃淡で明示。狭幅では現行の読み順を守り、列が狭ければ同じ論点ごとに縦に並べる。components/source-citation/ と末尾の「参考情報」はsummaryの開閉記号、字下げ、行間を揃える。長い資料名は折返し、出典URL・取得日・公式IRの別タブ案内を保持する。
- [ ] tests/components/ の quarterly-chart、fcf-chart、segment-band-chart、metric-chart、nongaap-tab、ebitda-page、earnings-summary、rakuten-earnings-summary、presentation-comparison、source-citation と tests/unit/animation-motion.test.ts を関係する図ごとに実行。閉→開→閉の後も他のタブ状態が変わらないことを確認。

### E. 4期MA比較の操作と結果を近づける

対象は app/compare/{page.tsx,panel.tsx,chart.tsx,panel.module.css}、tests/components/ma-comparison.test.tsx、tests/unit/ma-comparison.test.ts。以下は上から1件ずつ進める。

1. [ ] **指標と尺度**。PCとスマホの両方で、結果があるとき tabpanel 内に現在の metric を見出しとして1つ表示。初期の売上高・営業収益 → 営業利益で旧見出しが消え、新しい見出し・凡例・表の値が一致するテストから開始。既存のcompact限定strongを共通のh2へ移す。すぐ下に指数の基準説明または「4期移動平均（百万円）」を配置。実数に切り替えても基準期との比較表の指数・基準比は残す。
2. [ ] **操作列**。761px以上は閉じた「比較項目を選ぶ」とタブを同じ行にし、detailsを開いた時は選択欄が全幅を使い、後続要素を押し下げる。760px以下はボタン → タブ → 指標 → 尺度 → 2列凡例 → 全期間の図。dialog内にタブを移さない。検索は見えるラベルを付け、指標・検索・参照期の既存アクセシブル名を保持。シート内で完了ボタンに常時到達でき、完了・Escで起点にフォーカスが戻ることを確認。
3. [ ] **凡例**。PCの削除ボタンは線記号、連番、社名・指標、×の間に間隔を設ける。1440pxで4列、768pxで2列を目安に、長文はボタン内改行。現在の「…を外す」という名前と表の連番を維持。スマホの凡例は操作ボタンに見せない。Swatch と styleRows を再利用し、削除後の再採番で色や線種が変わらないことを確認。
4. [ ] **図の横移動**。chart.tsx のSVG直親に限定して実測。overflow時だけ名前付きregion、tabIndex=0、短い「横にスクロールして後の期間を表示」等の案内を付ける。FCFの先例を参照。ResizeObserver で親と図の幅変化を追い、依存値変更時も再測定し、解除処理を書く。共有の .scroll 全体に属性を足さない。テストは幅超過→同幅で案内とTab停止が消えること。768pxで右端まで操作し、390pxでは全期間が収まり案内が出ないことを実測。
5. [ ] **参照期と表**。図の直下に参照期selectを置き、選択中の縦線と表の参照期金額を対応させる。PCは数値列を右揃え、スマホは会社別カードで参照期金額と指数を強調。全期間表の期間列固定、caption、見出しセル、出典、定義差の注記、個社の該当図へのリンクを保持。グラフ点選択とselect変更の双方で異なる2期の数値を確認する。
6. [ ] **空状態**。検索0件は候補だけが空で選択結果は残る。全削除時は図と旧表が消え、再選択の案内が残る。valid自体が空のときは「比較可能な系列がありません。」を維持。検索中の一括操作は絞り込み内だけ。手動解除と指標非対応による一時除外を別々に作り、指標を戻すと後者だけ復帰することを検証。

### F. 仕様同期と最終確認

- [ ] 実装した段階ごとに openspec/specs/irinfo/spec.md の該当要件へ反映。Data Sources、Data Flow、Component Tree、Requirements を照合し変更のある箇所だけ更新。R1のh2数の古い記載と現行サマリーの見出しが競合する箇所は実DOMとテストを突き合わせ、サマリーの意味を失わせない。数値表や出典の一括整形は避ける。
- [ ] 各要件にWHEN/THENを最低1つ付ける。例「WHEN 一覧で会社行をキーボードで選ぶ THEN その会社の決算期を含むリンクから該当詳細へ進む」「WHEN 比較指標を変える THEN 表示中の指標見出しと図・表が同時に切り替わる」「WHEN 比較図が表示領域を超える THEN 図だけをキーボードで横移動できる」。既存要件と重複する場合は統合する。

## 4. テクニカルキーポイント

| 境界 | 守ること |
| --- | --- |
| Next.js | 一覧・個社・比較pageはServer Componentのまま。イベントとDOM測定は既存Client Component内に限定。初回renderでwindow幅を読まない。PanelのuseSyncExternalStoreとCSSの760px境界を合わせる |
| 比較データ | comparison() → Panel → Chart の流れを維持。ids、unavailable、metric、query、ref、modeを二重管理しない。modeでPanelを再マウントしない。points[k]のindexとvalueは同じ暦期。nullと0を区別し欠測の線をつながない |
| 財務表示 | 個社の累計・単独四半期・4期MA、比較の暦期、推計と実績、IFRSとNon-GAAPの区別を保持。既存formatterと注記を使い表示都合で丸め直さない |
| レイアウト | .page、.section、.scroll、共通タブへの一括上書きは影響範囲が広い。固有の調整はCSS Modulesかページ専用セレクタに限定。stickyの祖先に新たなoverflowを設けない |
| アクセシビリティ | DOM順と視覚順を一致させる。既存のid、hash、aria-controls、aria-labelledby、SVGのdesc、隠し表を維持。リンクで移動、buttonで操作、detailsで開閉。色だけで企業・増減・選択を伝えない |

## 5. ブラウザQAと完了条件

| 幅・状態 | 確認する操作と合格条件 |
| --- | --- |
| 1440×900、768×1024、390×844 | 全6ページで初期表示を比較。見出し、操作、最初のデータが順に読める。重なり、意図しない横移動、コンソールエラー、hydration警告がない |
| 320px、200%ズーム | 長い会社名・期・調整後タブ・桁の多い値・出典を確認。省略で意味を失わず、フォーカスが隠れない |
| 480/481、719/720px | 四半期、FCF、構成比の軸・図・横移動を確認。利益要因は別にfigure内容幅560px前後で確認 |
| 760/761pxの往復 | 比較シートとPC選択欄が二重表示されず、選択社、指標、参照期、モードが保持される。シートを開いた状態からのリサイズでも操作不能にならない |
| キーボード、タッチ、動きの軽減 | Tab・Shift+Tab・Enter・矢印・Home/End・Esc、目次の横スワイプ、図の点選択を試す。固定目次とハッシュ遷移、軽減時のアニメーション抑制を確認 |
| 状態差 | 4社→1社→0社→再選択、検索0件、非対応指標から復帰、欠測・負値、資料開閉を確認。既存の非同期描画中も空白が残らない。存在しないAPIやエラー画面を追加しない |

- [ ] スモーク1は一覧 → 楽天 → FCF → 調整後4期MA → 出典 → 見解 → 参考情報。各段階で会社、期間、説明、リンク先を照合。
- [ ] スモーク2は一覧 → 比較 → 企業を絞る → 参照期変更 → 実数 → 指数 → 設備投資額の個社リンク。選択が保たれ、リンク先のFCF図が目次の下に見えること。NTT・KDDI・ソフトバンクでも各社固有のタブと目次を確認。
- [ ] pnpm run typecheck、pnpm test、pnpm run build、git diff --check を実行。ビルド後は pnpm start で上記スモークを再確認。調査時点でlint、coverage、spec-refs、smoke-testの専用npm scriptsはない。着手時にCI等に実行手段があれば使う。なければ未実施の理由を明記し、仕様の参照先・アンカー照合と実ブラウザ確認を別に記録する。
- [ ] git status --short と git diff で対象を再確認。各変更のRed/Green、実行コマンドと結果、変更前後の代表画像の保存場所、未検証の環境と残課題を報告。既存差分を巻き込まず、hookを迂回しない。今回の計画保存には実装・コミット・プッシュを含めない。
