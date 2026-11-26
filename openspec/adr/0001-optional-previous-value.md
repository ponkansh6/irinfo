# ADR 0001: 前年同期値は optional & nullable にする

- 状態: 採用
- 決定: `financialMetricSchema.previousValue` は `number | null | undefined` とし、グラフ対象3指標のみ `getComparisonMetrics` で必須化する。
- 理由: グラフ非対象の8指標にダミー値を入れることを避けつつ、対象指標の欠落は fail fast で検出するため。
- 代替: 全指標必須（却下: ダミー値が必要）、専用スキーマ分離（却下: データ重複）。
