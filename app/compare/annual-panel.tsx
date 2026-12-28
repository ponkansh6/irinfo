"use client";
import { useMemo, useState } from "react";
import type { AnnualComparison } from "@/lib/data/annual-comparison";
import s from "./panel.module.css";
import tabs from "@/components/metric-chart/chart-view-tabs.module.css";
import { AnnualChart, styleRows, Swatch, useCompact } from "./chart";

const amount = (n: number | null | undefined) =>
  n == null ? "データなし" : Math.abs(n).toLocaleString("ja-JP");
const change = (index: number | null | undefined) =>
  index == null ? "データなし" : (index - 100).toLocaleString("ja-JP", {
    maximumFractionDigits: 1,
    signDisplay: "exceptZero",
  }) + "%";
const shortName = (name: string) => name.replace("株式会社", "");
const endMonth = (label: string | null | undefined) =>
  label?.match(/(\d+月期)$/)?.[1] ?? "";

export default function AnnualPanel({ data }: { data: AnnualComparison }) {
  const compact = useCompact();
  const styled = useMemo(() => styleRows(data.rows), [data.rows]);
  const [ids, setIds] = useState(() => data.rows.map((r) => r.id));
  const [mode, setMode] = useState<"value" | "index">("value");
  const [refYear, setRefYear] = useState<number | null>(() => data.years.at(-1) ?? null);
  const selected = styled.filter((r) => ids.includes(r.id));
  const count = data.years.length;
  const refIndex = refYear == null ? count - 1 : Math.max(0, data.years.indexOf(refYear));
  const canIndex = data.baseYear != null;
  const effectiveMode: "value" | "index" = !canIndex ? "value" : mode;
  const actual = effectiveMode === "value";
  const column = actual ? "人件費（百万円）" : `人件費増減率（${data.baseYear}年度＝0%）`;
  const tabKeys = canIndex ? (["value", "index"] as const) : (["value"] as const);

  if (!data.rows.length) return <p>比較できる年次データがありません。</p>;

  const allChecked = styled.every((r) => ids.includes(r.id));
  function toggleAll() {
    setIds(allChecked ? [] : styled.map((r) => r.id));
  }

  return (
    <section className={s.panel}>
      <h2 className={s.metric}>人件費</h2>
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
        {!canIndex && <p>全社共通の基準年度がないため、増減率を表示できません。</p>}
      </div>

      <div id="annual-panel" role="tabpanel" aria-labelledby={"annual-" + effectiveMode} data-mode={effectiveMode}>
        <p>{actual ? "連結・年次実績（百万円）" : `人件費増減率（${data.baseYear}年度＝0%）`}</p>
        <p>
          年度は期首の年です。3月決算の3社は4月〜翌3月、楽天は1〜12月です。
          {actual
            ? "人件費は正の金額で表示し、上ほど金額が大きくなります。"
            : `${data.baseYear}年度＝0%。各社の人件費が基準年度から10%増えると+10%、10%減ると-10%です。`}
        </p>
        <p>会社ごとに人件費の定義や範囲が異なります。個別の定義と出典は下で確認できます。</p>

        <div className={s.options}>
          {styled.map((r) => (
            <label key={r.id} style={{ color: r.color }}>
              <input
                type="checkbox"
                style={{ accentColor: r.color }}
                checked={ids.includes(r.id)}
                onChange={(e) =>
                  setIds(
                    e.target.checked
                      ? [...ids, r.id]
                      : ids.filter((id) => id !== r.id),
                  )
                }
              />
              {" "}<Swatch row={r} /> {compact ? shortName(r.name) : r.name}
            </label>
          ))}
          <button type="button" onClick={toggleAll}>
            {allChecked ? "全削除" : "全追加"}
          </button>
        </div>

        {selected.length === 0 ? (
          <p>比較する企業を選んでください。</p>
        ) : (
          <>
            <AnnualChart
              mode={effectiveMode}
              rows={selected}
              years={data.years}
              compact={compact}
              current={refIndex}
              select={(i) => setRefYear(data.years[i] ?? null)}
              baseYear={data.baseYear}
            />
            <div className={s.bar}>
              <strong>基準期との比較</strong>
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
                  {selected.map((r) => {
                    const p = r.points[refIndex];
                    return (
                      <tr key={r.id}>
                        <th scope="row" style={{ color: r.color }}>
                          <Swatch row={r} /> {r.name}
                        </th>
                        <td data-label="決算期">{p?.label ?? "—"}</td>
                        <td data-label={column}>
                          <b>{actual ? amount(p?.value) : change(p?.index)}</b>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <details>
              <summary>全期間の{column}</summary>
              <div className={s.scroll}>
                <table>
                  <caption>{column}</caption>
                  <thead>
                    <tr>
                      <th scope="col">年度</th>
                      {selected.map((r) => (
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
                        {selected.map((r) => {
                          const p = r.points[yi];
                          return (
                            <td key={r.id}>
                              {actual ? amount(p?.value) : change(p?.index)}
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
              {selected.map((r) => (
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
    </section>
  );
}
