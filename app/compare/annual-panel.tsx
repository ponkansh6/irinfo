"use client";
import { useMemo, useState } from "react";
import {
  annualComparisonKeys,
  annualComparisonLabels,
  annualComparisonShortLabels,
  comparisonUnits,
  formatComparisonValue,
  isRatioKey,
  type AnnualComparisonKey,
} from "@/lib/data/comparison-metric-definitions";
import type { AnnualComparisonDetail } from "@/lib/data/annual-comparison";
import s from "./panel.module.css";
import tabs from "@/components/metric-chart/chart-view-tabs.module.css";
import { AnnualChart, styleRows, Swatch, useCompact } from "./chart";
import MetricPicker from "./metric-picker";
import CompanyPicker from "./company-picker";
import ComparisonLegend from "./comparison-legend";

const amount = (n: number | null | undefined) =>
  n == null ? "データなし" : Math.abs(n).toLocaleString("ja-JP");
const formatSignedAmount = (n: number | null | undefined) =>
  n == null ? "データなし" : n.toLocaleString("ja-JP");
const change = (index: number | null | undefined) =>
  index == null ? "データなし" : index.toLocaleString("ja-JP", {
    maximumFractionDigits: 1,
  });
const shortName = (name: string) => name.replace("株式会社", "");
const endMonth = (label: string | null | undefined) =>
  label?.match(/(\d+月期)$/)?.[1] ?? "";

export default function AnnualPanel({ datasets }: { datasets: Record<AnnualComparisonKey, AnnualComparisonDetail> }) {
  const compact = useCompact();
  const [metric, setMetric] = useState<AnnualComparisonKey>("personnel");
  const data = datasets[metric];
  const styled = useMemo(() => styleRows(data.rows), [data.rows]);

  const [selectedSlugs, setSelectedSlugs] = useState<string[]>(() => data.rows.map((r) => r.slug));
  const [mode, setMode] = useState<"value" | "index">("value");
  const [refYear, setRefYear] = useState<number | null>(() => data.years.at(-1) ?? null);
  const [query, setQuery] = useState("");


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
  const unit = comparisonUnits[metric];
  const column = actual ? `${data.label}（${unit}）` : `${data.label}指数（${data.baseYear}年度＝100）`;
  const formatValue = (value: number | null | undefined) =>
    isRatioKey(metric)
      ? formatComparisonValue(metric, value)
      : metric === "personnel"
        ? amount(value)
        : formatSignedAmount(value);
  const tabKeys = canIndex ? (["value", "index"] as const) : (["value"] as const);

  function toggleAll(visibleSlugs: string[], allChecked: boolean) {
    if (allChecked) {
      setSelectedSlugs(query.trim() ? selectedSlugs.filter((slug) => !visibleSlugs.includes(slug)) : []);
    } else {
      setSelectedSlugs([...new Set([...selectedSlugs, ...visibleSlugs])]);
    }
  }
  function changeMetric(next: string) {
    setMetric(next as AnnualComparisonKey);
    setQuery("");
  }

  const metricPicker = (
    <MetricPicker
      name="annual-metric"
      value={metric}
      options={annualComparisonKeys.map((key) => ({
        key,
        label: annualComparisonLabels[key],
        shortLabel: annualComparisonShortLabels[key],
        actualOnly: datasets[key].baseYear == null || !datasets[key].rows.some((r) => !r.reason),
      }))}
      onChange={changeMetric}
      compact={compact}
    />
  );
  const companyPicker = (
  <CompanyPicker
      idPrefix="annual"
      compact={compact}
      companies={styled.map((r) => ({
        slug: r.slug,
        name: r.name,
        ticker: r.ticker,
        color: r.color,
        dash: r.dash,
        marker: r.marker,
        actualOnly: Boolean(r.reason),
      }))}
      selectedSlugs={selectedSlugs}
      selectedCount={selected.length}
      query={query}
      onQueryChange={setQuery}
      onToggle={(slug, checked) =>
        setSelectedSlugs(checked ? [...new Set([...selectedSlugs, slug])] : selectedSlugs.filter((s2) => s2 !== slug))
      }
      onToggleAll={toggleAll}
      />
  );
  const tablist = (
    <>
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
                  next = canIndex ? (key === "value" ? "index" : "value") : "value";
                  break;
                default:
                  return;
              }
              event.preventDefault();
              setMode(next);
              document.getElementById("annual-" + next)?.focus();
            }}
          >
            {key === "value" ? "実数比較" : "指数比較"}
          </button>
        ))}
      </div>
      {!canIndex && (
        <p>
          {data.baseYear == null
            ? "全社共通の基準年度がないため、指数を表示できません。"
            : "指数比較の対象となる企業がないため、実数のみ表示します。"}
        </p>
      )}
    </>
  );
  const excludedNote = excludedSelected.length > 0 && (
    <p className={s.excludedNote} role="note" aria-label="比較対象の注記">
      <span aria-hidden="true">※ </span>
      {excludedSelected
        .map(
          (r) =>
            `${shortName(r.name)}（${data.baseYear != null ? `${data.baseYear}年度基準: ` : ""}${r.reason}）`,
        )
        .join("、")}
      {!actual && " 実数比較で確認できます。"}
    </p>
  );
  return (
    <section className={s.panel} aria-label="長期比較">
      {compact ? (
        <>
          <div className={s.headingRow}>
            {metricPicker}
            {companyPicker}
          </div>
          <div className={s.controlBar}>{tablist}</div>
        </>
      ) : (
        <>
          {metricPicker}
          <div className={s.controlBar}>
            {companyPicker}
            {tablist}
          </div>
        </>
      )}
      <div id="annual-panel" role="tabpanel" aria-labelledby={"annual-" + effectiveMode} data-mode={effectiveMode}>
        {!compact && <h2 className={s.metric}>{data.label}</h2>}
        <p className={s.scale}>
          {actual
            ? `連結・年次実績（${unit}）`
            : `${data.baseYear}年度＝100（指数110は＋10%）`}
        </p>
        {(!compact || selected.length !== displayed.length) && (
          <p className={s.countLine}>選択{selected.length}社・表示{displayed.length}社</p>
        )}


        {data.rows.length === 0 ? (
          <p>比較できる年次データがありません。</p>
        ) : selected.length === 0 ? (
          <p>比較する企業を選んでください。</p>
        ) : displayed.length === 0 ? (
          <>
            <p>選択中の企業は指数比較の対象外です。実数比較で確認できます。</p>
            {excludedSelected.length > 0 && (
              <p className={s.excludedNote} role="note" aria-label="比較対象の注記">
                <span aria-hidden="true">※ </span>
                {excludedSelected
                  .map(
                    (r) =>
                      `${shortName(r.name)}（${data.baseYear != null ? `${data.baseYear}年度基準: ` : ""}${r.reason}）`,
                  )
                  .join("、")}
              </p>
            )}
          </>
        ) : (
          <>
            {compact ? (
              <ComparisonLegend rows={displayed} />
            ) : (
              <div className={s.series}>
                {displayed.map((r, j) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setSelectedSlugs(selectedSlugs.filter((slug) => slug !== r.slug))}
                    aria-label={`${r.name}${r.metricLabel ?? data.label}を外す`}
                  >
                    <Swatch row={r} />
                    <span>{j + 1}. {r.name}{r.metricLabel ? <small>（{r.metricLabel}）</small> : null}</span>
                    <span aria-hidden="true">×</span>
                  </button>
                ))}
              </div>
            )}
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
            {metric === "operatingIncome" && displayed.some((r) => r.slug === "hitachi") && (
              <p className={s.excludedNote} role="note" aria-label="日立の指標注記">
                <span aria-hidden="true">※ </span>日立製作所は会社公表の調整後営業利益を使用しています。他社の営業利益とは定義が異なります。
              </p>
            )}
            {excludedNote}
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
                    const displayVal = actual ? formatValue(p?.value) : change(p?.index);
                    return (
                      <tr key={r.id}>
                        <th scope="row" style={{ color: r.color }}>
                          <Swatch row={r} /> {r.name}{r.metricLabel ? `（${r.metricLabel}）` : ""}
                        </th>
                        <td data-label="決算期">{p?.label?.endsWith("年3月期") ? `${p.year}年度` : p?.label ?? "—"}</td>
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
              <p>
                ※ 営業費用は「売上高・営業収益 − 営業利益」の算式で算出した差額であり、その他の収益・費用等を含むため、開示される費用合計とは異なる場合があります。
              </p>
            )}
            {data.note && <p>※ {data.note}</p>}
            {metric === "capitalExpenditures" && (
              <p>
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
                          {compact ? shortName(r.name) : r.name}{r.metricLabel ? `（${r.metricLabel}）` : ""}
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
                              {actual ? formatValue(p?.value) : change(p?.index)}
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
                  <p><strong>{r.name}{r.metricLabel ? `（${r.metricLabel}）` : ""}</strong> — {r.note}</p>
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
              ? displayed.some((r) => r.slug === "hitachi")
                ? "営業利益は各社の連結営業利益の実績（日立製作所はグラフ下の注記参照）で、営業損失はマイナスで表示します。"
                : "営業利益は連結営業利益の実績で、営業損失はマイナスで表示します。"
              : metric === "netIncomeAttributableToOwners"
                ? "親会社帰属利益は親会社の所有者／株主に帰属する当期利益の実績で、帰属損失はマイナスで表示します。"
              : metric === "operatingExpenses"
                ? "営業費用は「売上高・営業収益 − 営業利益」の算式による差額です。"
                : metric === "capitalExpenditures"
                  ? "設備投資額は有形固定資産および無形資産等の取得による支出で、範囲は会社ごとに異なります。"
                  : isRatioKey(metric)
                    ? `${data.label}は当サイトの算出値です。分母が0以下、または必要な残高・EBITDAが未開示の年度は表示しません。`
                    : "売上高・営業収益の連結実績です。"}
          会社ごとに定義や範囲が異なります。個別の定義と出典は「各社の定義と出典」で確認できます。
          {canIndex
            ? `${data.baseYear}年度＝100。各社の${data.label}が基準年度から10%増えると指数110、10%減ると指数90です。`
            : "全社共通の基準年度がない、または指数比較の対象企業がないため、実数のみ表示します。"}
          営業利益・親会社帰属利益・ROIC・純利益率の指数比較では、基準年度がマイナス・ゼロまたは比較期間中にマイナスの年度がある企業は対象外となり、実数のみの比較となります。ネットデット/EBITDAは基準年度が正であれば、その後のネットキャッシュ（マイナス）も指数に表示します。
          欠測期間は線が途切れ、表では「データなし」と表示されます。
        </p>
      </details>
    </section>
  );
}
