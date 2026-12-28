"use client";
import { useMemo, useState } from "react";
import {
  annualMetricKeys,
  annualMetricLabels,
  type AnnualMetricKey,
} from "@/lib/data/annual-metrics";
import type {
  AnnualComparisonDetail,
  AnnualRow,
} from "@/lib/data/annual-comparison";
import s from "./panel.module.css";
import tabs from "@/components/metric-chart/chart-view-tabs.module.css";
import { AnnualChart, styleRows, Swatch, useCompact } from "./chart";

const amount = (n: number | null | undefined) =>
  n == null ? "データなし" : Math.abs(n).toLocaleString("ja-JP");
const formatSignedAmount = (n: number | null | undefined) =>
  n == null ? "データなし" : n.toLocaleString("ja-JP");
const change = (index: number | null | undefined) =>
  index == null ? "データなし" : (index - 100).toLocaleString("ja-JP", {
    maximumFractionDigits: 1,
    signDisplay: "exceptZero",
  }) + "%";
const shortName = (name: string) => name.replace("株式会社", "");
const endMonth = (label: string | null | undefined) =>
  label?.match(/(\d+月期)$/)?.[1] ?? "";

export default function AnnualPanel({ datasets }: { datasets: Record<AnnualMetricKey, AnnualComparisonDetail> }) {
  const compact = useCompact();
  const [metric, setMetric] = useState<AnnualMetricKey>("personnel");
  const data = datasets[metric];
  const styled = useMemo(() => styleRows(data.rows), [data.rows]);

  const [selectedSlugs, setSelectedSlugs] = useState<string[]>(() => data.rows.map((r) => r.slug));
  const [mode, setMode] = useState<"value" | "index">("value");
  const [refYear, setRefYear] = useState<number | null>(() => data.years.at(-1) ?? null);


  const selected = styled.filter((r) => selectedSlugs.includes(r.slug));
  const count = data.years.length;
  const refIndex =
    refYear != null && data.years.includes(refYear)
      ? data.years.indexOf(refYear)
      : count - 1;
  const canIndex = data.baseYear != null && styled.some((r) => !r.reason);
  const effectiveMode: "value" | "index" = !canIndex ? "value" : mode;
  const actual = effectiveMode === "value";
  const displayed = actual ? selected : selected.filter((r) => !r.reason);
  const excludedSelected = selected.filter((r) => r.reason);
  const column = actual ? `${data.label}（百万円）` : `${data.label}増減率（${data.baseYear}年度＝0%）`;
  const tabKeys = canIndex ? (["value", "index"] as const) : (["value"] as const);

  const allChecked = styled.every((r) => selectedSlugs.includes(r.slug));
  function toggleAll() {
    setSelectedSlugs(allChecked ? [] : styled.map((r) => r.slug));
  }

  return (
    <section className={s.panel}>
      <div className={s.bar} style={{ marginBottom: "1rem" }}>
        <label>
          長期比較の指標
          <select
            aria-label="長期比較の指標"
            value={metric}
            onChange={(e) => setMetric(e.target.value as AnnualMetricKey)}
            style={{ marginLeft: "0.5rem", padding: "0.25rem 0.5rem" }}
          >
            {annualMetricKeys.map((k) => (
              <option key={k} value={k}>
                {annualMetricLabels[k]}
              </option>
            ))}
          </select>
        </label>
      </div>

      <h2 className={s.metric}>{data.label}</h2>
      <div className={s.bar}>
        <div className={tabs.tabs} role="tablist" aria-label="長期の比較方法">
          {tabKeys.map((key) => (
            <button
              type="button"
              className={tabs.tab}
              key={key}
              id={"annual-" + key}
              role="tab"
              aria-selected={effectiveMode === key}
              tabIndex={effectiveMode === key ? 0 : -1}
              aria-controls="annual-panel"
              onClick={() => setMode(key)}
              onKeyDown={(event) => {
                let next: "value" | "index";
                switch (event.key) {
                  case "Home":
                    next = "value";
                    break;
                  case "End":
                    next = canIndex ? "index" : "value";
                    break;
                  case "ArrowLeft":
                  case "ArrowRight":
                  case "ArrowUp":
                  case "ArrowDown":
                    next = canIndex
                      ? key === "value" ? "index" : "value"
                      : "value";
                    break;
                  default:
                    return;
                }
                event.preventDefault();
                setMode(next);
                document.getElementById("annual-" + next)?.focus();
              }}
            >
              {key === "value" ? "実額比較" : "増減率比較"}
            </button>
          ))}
        </div>
        {!canIndex && (
          <p>
            {data.baseYear == null
              ? "全社共通の基準年度がないため、増減率を表示できません。"
              : "増減率の対象となる企業がないため、実額のみ表示します。"}
          </p>
        )}
      </div>

      <div id="annual-panel" role="tabpanel" aria-labelledby={"annual-" + effectiveMode} data-mode={effectiveMode}>
        <p>
          {actual
            ? "連結・年次実績（百万円）"
            : `${data.baseYear}年度＝0%（＋10%は基準年度比1.1倍）`}
        </p>

        <div className={s.options}>
          {styled.map((r) => (
            <label key={r.id} style={{ color: r.color }}>
              <input
                type="checkbox"
                style={{ accentColor: r.color }}
                checked={selectedSlugs.includes(r.slug)}
                onChange={(e) =>
                  setSelectedSlugs(
                    e.target.checked
                      ? [...selectedSlugs, r.slug]
                      : selectedSlugs.filter((slug) => slug !== r.slug),
                  )
                }
              />
              {" "}<Swatch row={r} /> {compact ? shortName(r.name) : r.name}
              {r.reason ? <small style={{ marginLeft: "0.25rem", color: "#a13e28" }}>（実額比較のみ）</small> : null}
            </label>
          ))}
          <button type="button" onClick={toggleAll}>
            {allChecked ? "全削除" : "全追加"}
          </button>
        </div>

        {excludedSelected.length > 0 && (
          <p style={{ fontSize: "0.9rem", color: "#a13e28", marginTop: "0.5rem" }}>
            {excludedSelected
              .map((r) => `${shortName(r.name)}（${data.baseYear}年度基準: ${r.reason}）`)
              .join("、")}
            は増減率比較の対象外（実額比較のみ）です。
          </p>
        )}

        {data.rows.length === 0 ? (
          <p>比較できる年次データがありません。</p>
        ) : selected.length === 0 ? (
          <p>比較する企業を選んでください。</p>
        ) : displayed.length === 0 ? (
          <p>選択中の企業は増減率比較の対象外です。実額比較で確認できます。</p>
        ) : (
          <>
            <AnnualChart
              mode={effectiveMode}
              rows={displayed}
              years={data.years}
              compact={compact}
              current={refIndex}
              select={(i) => setRefYear(data.years[i] ?? null)}
              baseYear={data.baseYear}
              metric={metric}
            />
            <div className={s.bar}>
              <strong>{actual ? "参照年度の実績" : "基準期との比較"}</strong>
              <label>
                参照年度
                <select
                  aria-label="参照年度"
                  value={data.years[refIndex] ?? ""}
                  onChange={(e) => setRefYear(Number(e.target.value))}
                >
                  {data.years.map((y) => (
                    <option key={y} value={y}>{y}年度</option>
                  ))}
                </select>
              </label>
            </div>
            <div className={s.scroll}>
              <table className={compact ? s.cards : undefined}>
                <caption>{column}</caption>
                <thead>
                  <tr>
                    <th scope="col">企業名</th>
                    <th scope="col">決算期</th>
                    <th scope="col">{column}</th>
                  </tr>
                </thead>
                <tbody>
                  {displayed.map((r) => {
                    const p = r.points[refIndex];
                    const displayVal = actual
                      ? metric === "personnel"
                        ? amount(p?.value)
                        : formatSignedAmount(p?.value)
                      : change(p?.index);
                    return (
                      <tr key={r.id}>
                        <th scope="row" style={{ color: r.color }}>
                          <Swatch row={r} /> {r.name}
                        </th>
                        <td data-label="決算期">{p?.label ?? "—"}</td>
                        <td data-label={column}>
                          <b>{displayVal}</b>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {metric === "operatingExpenses" && (
              <p style={{ fontSize: "0.9rem", color: "#53647b" }}>
                ※ 営業費用は「売上高・営業収益 − 営業利益」の算式で算出した差額であり、その他の収益・費用等を含むため、開示される費用合計とは異なる場合があります。
              </p>
            )}
            {metric === "capitalExpenditures" && (
              <p style={{ fontSize: "0.9rem", color: "#53647b" }}>
                ※ 設備投資額は有形固定資産および無形資産等の取得による支出で、範囲は会社ごとに異なります（NTTは投資不動産等を含む）。
              </p>
            )}

            <details>
              <summary>全期間の{column}</summary>
              <div className={s.scroll}>
                <table>
                  <caption>{column}</caption>
                  <thead>
                    <tr>
                      <th scope="col">年度</th>
                      {displayed.map((r) => (
                        <th key={r.id} scope="col" style={{ color: r.color }}>
                          {compact ? shortName(r.name) : r.name}
                          <small> · {endMonth(r.points.at(-1)?.label)}</small>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {data.years.map((year, yi) => (
                      <tr key={year}>
                        <th scope="row">{year}年度</th>
                        {displayed.map((r) => {
                          const p = r.points[yi];
                          return (
                            <td key={r.id}>
                              {actual
                                ? metric === "personnel"
                                  ? amount(p?.value)
                                  : formatSignedAmount(p?.value)
                                : change(p?.index)}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </details>

            <details>
              <summary>各社の定義と出典</summary>
              {displayed.map((r) => (
                <div key={r.id}>
                  <p><strong>{r.name}</strong> — {r.note}</p>
                  {r.reports.map(([label, url]) => (
                    <p key={r.id + url}><a href={url}>{r.name} {label}</a></p>
                  ))}
                </div>
              ))}
            </details>
          </>
        )}

      </div>
      <details>
        <summary>比較対象について</summary>
        <p>
          年度は期首の年です。3月決算の3社は4月〜翌3月、楽天は1〜12月です。
          {metric === "personnel"
            ? "人件費は正の金額で表示し、上ほど金額が大きくなります。"
            : metric === "operatingIncome"
              ? "営業利益は連結営業利益の実績で、営業損失はマイナスで表示します。"
              : metric === "operatingExpenses"
                ? "営業費用は「売上高・営業収益 − 営業利益」の算式による差額です。"
                : metric === "capitalExpenditures"
                  ? "設備投資額は有形固定資産および無形資産等の取得による支出で、範囲は会社ごとに異なります。"
                  : "売上高・営業収益の連結実績です。"}
          会社ごとに定義や範囲が異なります。個別の定義と出典は「各社の定義と出典」で確認できます。
          {canIndex
            ? `${data.baseYear}年度＝0%。各社の${data.label}が基準年度から10%増えると+10%、10%減ると-10%です。`
            : "全社共通の基準年度がない、または増減率の対象企業がないため、実額のみ表示します。"}
          営業利益の増減率比較では、基準年度が赤字・ゼロまたは比較期間中に営業赤字がある企業は対象外となり、実額のみの比較となります。
          欠測期間は線が途切れ、表では「データなし」と表示されます。
        </p>
      </details>
    </section>
  );
}
