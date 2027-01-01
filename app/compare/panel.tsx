"use client";
import { useMemo, useState } from "react";
import type { Row } from "@/lib/data/ma-comparison";
import s from "./panel.module.css";
import tabs from "@/components/metric-chart/chart-view-tabs.module.css";
import { type Mode, Chart, period, styleRows, Swatch, useCompact } from "./chart";
import MetricPicker from "./metric-picker";
import HitachiNote from "./hitachi-note";
import ReferencePeriod from "./reference-period";
import CompanyPicker from "./company-picker";
import ComparisonLegend from "./comparison-legend";
import {
  comparisonUnits,
  formatComparisonValue,
  isRatioKey,
} from "@/lib/data/comparison-metric-definitions";
const amount = (n: number | null | undefined) =>
  n == null ? "データなし" : n.toLocaleString("ja-JP");
const change = new Intl.NumberFormat("ja-JP", {
  signDisplay: "exceptZero",
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});
const shortName = (name: string) => name.replace("株式会社", "");
const metricOrder = [
  "operatingRevenue",
  "operatingIncome",
  "netIncomeAttributableToOwners",
  "operatingExpenses",
  "capitalExpenditures",
  "ebitda",
  "ebitdaDepreciation",
  "roic",
  "netProfitMargin",
  "netDebtToEbitda",
];
const metricShortLabels: Record<string, string> = {
  operatingRevenue: "売上・収益",
  operatingIncome: "営業利益",
  netIncomeAttributableToOwners: "帰属利益",
  operatingExpenses: "営業費用",
  capitalExpenditures: "設備投資",
  ebitda: "EBITDA",
  ebitdaDepreciation: "償却費等",
  roic: "ROIC",
  netProfitMargin: "純利益率",
  netDebtToEbitda: "純負債/EBITDA",
};
export default function Panel({ rows }: { rows: Row[] }) {
  const compact = useCompact();
  const [mode, setMode] = useState<Mode>("value");
  const actual = mode === "value";
  const valid = useMemo(
    () => styleRows(rows.filter((r) => r.points.some((point) => point?.value != null))),
    [rows],
  );
  const metricOptions = metricOrder
    .filter((key) => valid.some((r) => r.key === key))
    .concat([...new Set(valid.map((r) => r.key))].filter((key) => !metricOrder.includes(key)))
    .map((key) => ({
      key,
      label: valid.find((r) => r.key === key)!.metric,
      shortLabel: metricShortLabels[key],
      actualOnly: !valid.some((r) => r.key === key && r.base !== null),
    }));
  const initialMetric = metricOptions.some((o) => o.key === "operatingRevenue")
    ? "operatingRevenue"
    : metricOptions[0]?.key ?? "";
  const initial = valid
    .filter((r) => r.key === initialMetric)
    .slice(0, 4)
    .map((r) => r.id);
  const [ids, set] = useState(initial),
    [metricKey, choose] = useState(initialMetric),
    [unavailable, setUnavailable] = useState<Row[]>([]),
    [query, search] = useState(""),
    [ref, select] = useState<number | null>(null);
  const metric = metricOptions.find((o) => o.key === metricKey)?.label ?? "";
  const unit = comparisonUnits[metricKey as keyof typeof comparisonUnits] ?? "百万円";
  const amountFor = (value: number | null | undefined) =>
    isRatioKey(metricKey) ? formatComparisonValue(metricKey, value) : amount(value);
  const remembered = valid.filter((r) => ids.includes(r.id));
  const selected = remembered.filter((r) => actual || r.base !== null);
  const actualOnly = remembered.filter((r) => r.base === null);
  const metricRows = valid.filter((r) => r.key === metricKey);
  const count = Math.max(0, ...selected.map((r) => r.points.length));
  const i = ref === null || ref >= count ? count - 1 : ref;
  const periods = Array.from({ length: count }, (_, k) => k);
  const sources = new Map(
    selected.flatMap((r) =>
      r.sources.map(
        (a) => [r.slug + ":" + a.url, { ...a, company: r.name }] as const,
      ),
    ),
  );
  if (!valid.length) return <p>比較可能な系列がありません。</p>;
  function toggleAll(visibleSlugs: string[], allChecked: boolean) {
    const visible = new Set(
      metricRows.filter((r) => visibleSlugs.includes(r.slug)).map((r) => r.id),
    );
    if (allChecked) {
      set(query.trim() ? ids.filter((id) => !visible.has(id)) : []);
      if (!query.trim()) setUnavailable([]);
    } else {
      set([...new Set([...ids, ...visible])]);
    }
  }
  function toggleCompany(slug: string, checked: boolean) {
    const row = metricRows.find((r) => r.slug === slug);
    if (!row) return;
    set(checked ? [...new Set([...ids, row.id])] : ids.filter((id) => id !== row.id));
  }
  function changeMetric(next: string) {
    choose(next);
    search("");
    const companies = new Map(
      [...remembered, ...unavailable].map((r) => [r.slug, r]),
    );
    const matching = valid.filter(
      (r) => r.key === next && companies.has(r.slug),
    );
    set(matching.map((r) => r.id));
    setUnavailable(
      [...companies.values()].filter(
        (company) => !matching.some((r) => r.slug === company.slug),
      ),
    );
  }
  const excludedNames = unavailable
    .filter(
      (company) =>
        !valid.some((r) => r.slug === company.slug && r.key === metricKey),
    )
    .map((company) => shortName(company.name));
  const metricPicker = <MetricPicker name="ma-metric" value={metricKey} options={metricOptions} onChange={changeMetric} compact={compact} />;
  const companyPicker = (
    <CompanyPicker
      idPrefix="ma"
      compact={compact}
      companies={metricRows.map((r) => ({
        slug: r.slug,
        name: r.name,
        ticker: r.ticker,
        color: r.color,
        dash: r.dash,
        marker: r.marker,
        actualOnly: !actual && r.base === null,
      }))}
      selectedSlugs={remembered.map((r) => r.slug)}
      selectedCount={remembered.length}
      query={query}
      onQueryChange={search}
      onToggle={toggleCompany}
      onToggleAll={toggleAll}
      onReplace={(slugs) => {
        set(metricRows.filter((row) => slugs.includes(row.slug)).map((row) => row.id));
        setUnavailable([]);
      }}
      unavailableNames={excludedNames}
    />
  );
  const tablist = (
    <div className={tabs.tabs} role="tablist" aria-label="比較方法">
      {(["value", "index"] as const).map((key) => (
        <button
          type="button"
          className={tabs.tab}
          key={key}
          id={"ma-" + key}
          role="tab"
          aria-selected={mode === key}
          tabIndex={mode === key ? 0 : -1}
          aria-controls="ma-panel"
          onClick={() => setMode(key)}
          onKeyDown={(event) => {
            let next: Mode;
            switch (event.key) {
              case "Home":
                next = "value";
                break;
              case "End":
                next = "index";
                break;
              case "ArrowLeft":
              case "ArrowRight":
              case "ArrowUp":
              case "ArrowDown":
                next = key === "index" ? "value" : "index";
                break;
              default:
                return;
            }
            event.preventDefault();
            setMode(next);
            document.getElementById("ma-" + next)?.focus();
          }}
        >
          {key === "index" ? "指数比較" : "実数比較"}
        </button>
      ))}
    </div>
  );
  const hasHitachi = selected.some((r) => r.slug === "hitachi");
  const excludedNote = actualOnly.length > 0 && (
    <p className={s.excludedNote} role="note" aria-label="比較対象の注記">
      <span aria-hidden="true">※ </span>
      {actual
        ? "指数比較の対象外の企業は、指数と基準比を「—」で表示します（理由は末尾の「比較対象について」）。"
        : actualOnly
            .map((r) => `${shortName(r.name)}（${r.reason}）`)
            .join("、") +
          "は指数比較の対象外のため、実数比較で確認できます。"}
    </p>
  );
  return (
    <section className={s.panel} aria-label="4期MA比較">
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
      <div
        id="ma-panel"
        role="tabpanel"
        aria-labelledby={"ma-" + mode}
        data-mode={mode}
      >
        {!compact && <h2 className={s.metric}>{metric}</h2>}
        <p className={s.scale}>{actual ? `4期移動平均（${unit}）` : "2024年1〜3月＝100（指数110は＋10%）"}</p>
        {(!compact || remembered.length !== selected.length) && (
          <p className={s.countLine}>選択{remembered.length}社・表示{selected.length}社</p>
        )}
        {count ? (
          <>
            {compact ? (
              <ComparisonLegend rows={selected} />
            ) : (
              <div className={s.series}>
                {selected.map((r, j) => (
                  <button
                    key={r.id}
                    onClick={() => set(ids.filter((id) => id !== r.id))}
                    aria-label={r.name + r.label + "を外す"}
                  >
                    <Swatch row={r} />
                    <span>
                      {j + 1}. {r.name}
                      <small>{r.metricLabel ?? r.label}</small>
                    </span>
                    <span aria-hidden="true">×</span>
                  </button>
                ))}
              </div>
            )}
            <Chart
              mode={mode}
              compact={compact}
              rows={selected}
              count={count}
              current={i}
              select={select}
            />
            {hasHitachi && <HitachiNote metric={metricKey} />}
            {excludedNote}
            <ReferencePeriod title="基準期との比較" unit="四半期" values={periods}
              current={i} format={period} onChange={select} />
            <div className={s.scroll}>
              <table className={compact ? s.cards : undefined}>
                <caption>4期MA（{unit}）と指数</caption>
                <thead>
                  <tr>
                    {["企業・指標", "基準期", "参照期", "指数", "基準比"].map(
                      (h) => (
                        <th scope="col" key={h}>
                          {h}
                        </th>
                      ),
                    )}
                  </tr>
                </thead>
                <tbody>
                  {selected.map((r, j) => {
                    const p = r.points[i];
                    return (
                      <tr key={r.id}>
                        <th scope="row">
                          <a
                            href={"/companies/" + r.slug + "#" + r.anchor}
                            style={{ color: r.color }}
                          >
                            {compact ? (
                              <>
                                <Swatch row={r} /> {shortName(r.name)}
                              </>
                            ) : (
                              `${j + 1} ${r.name}`
                            )}{" "}
                            · {r.label}
                          </a>
                        </th>
                        <td data-label="基準期">{amountFor(r.points[0]?.value)}</td>
                        <td data-label="参照期">
                          {actual ? (
                            <b>{amountFor(p?.value)}</b>
                          ) : (
                            amountFor(p?.value)
                          )}
                        </td>
                        <td data-label="指数">
                          {actual ? (
                            (p?.index?.toFixed(1) ?? "—")
                          ) : (
                            <b>{p?.index?.toFixed(1) ?? "—"}</b>
                          )}
                        </td>
                        <td data-label="基準比">
                          {p?.index != null ? change.format(p.index - 100) + "%" : "—"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {selected.some((r) => r.key === "capitalExpenditures") && (
              <p>
                設備投資額は有形・無形資産の取得支出。NTTは投資不動産の取得も含みます。
              </p>
            )}
            {selected.some((r) => r.key === "operatingExpenses") && (
              <p>
                {hasHitachi && "日立製作所以外の"}営業費用は売上高・営業収益から営業利益を引いた額です。その他の収益・費用も反映されるため、各社の開示額と異なる場合があります。
              </p>
            )}
            {selected.some((r) => r.slug === "fujitsu" && (r.key === "ebitda" || r.key === "ebitdaDepreciation" || r.key === "netDebtToEbitda")) && (
              <p>富士通の基準期（2024年1〜3月）は2023年度通期合計（継続事業）から算出した窓平均です。2024年4〜6月〜2024年10〜12月は、継続事業の四半期内訳を会社資料で確認できていないため表示していません。</p>
            )}
            {selected.some((r) => r.key === "ebitda" || r.key === "ebitdaDepreciation") && (
              <p>EBITDAの定義は各社で異なります。NTTは使用権資産の償却を除外、楽天はNon-GAAP営業利益との差額（減価償却費等）、ソフトバンクは除却損を含む加算額、KDDIは減価償却費及び償却費を表示します。KDDIの2024年度以前は訂正後EBITDA、2025年度以降は調整後EBITDAです。2025年度Q1〜Q3の4期MAには両方が混在します。楽天は差額を減価償却費等の加算額として算出し、減価償却費単独とは限りません。ソフトバンクは億円単位の公表値から算出しています。</p>
            )}
            {metricKey === "roic" && (
              <p>ROIC（概算）＝直近4四半期の営業利益合計（日立製作所は調整後営業利益合計）×（1−仮定税率30%）÷期首・期末の投下資本（有利子負債＋自己資本）平均×100。当サイトの算出値で、会社公表値ではありません。仮定税率は各社の実効税率ではありません。有利子負債・現金・自己資本・EBITDAの連結範囲は会社ごとに異なります（出典と各社ページの投下資本の補足を参照）。</p>
            )}
            {metricKey === "netProfitMargin" && (
              <p>純利益率＝直近4四半期の親会社帰属利益合計÷売上高・営業収益合計×100。当サイトの算出値です。</p>
            )}
            {metricKey === "netDebtToEbitda" && (
              <p>ネットデット/EBITDA＝四半期末の（有利子負債−現金及び現金同等物）÷直近4四半期のEBITDA合計。当サイトの算出値で、EBITDAの定義と有利子負債・現金の連結範囲は会社ごとに異なります（出典と各社ページの投下資本の補足を参照）。マイナスはネットキャッシュです。</p>
            )}
            <details>
              <summary>全期間の{actual ? "実数" : "指数"}</summary>
              <div className={s.scroll}>
                <table>
                  <caption>
                    {actual ? `4期MA（${unit}）` : "2024年1〜3月＝100"}
                  </caption>
                  <thead>
                    <tr>
                      <th>期間</th>
                      {selected.map((r) => (
                        <th key={r.id} style={{ color: r.color }}>
                          {compact ? shortName(r.name) : r.name} · {r.label}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {periods.map((k) => (
                      <tr key={k}>
                        <th>{period(k)}</th>
                        {selected.map((r) => (
                          <td key={r.id}>
                            {actual
                              ? amountFor(r.points[k]?.value)
                              : (r.points[k]?.index?.toFixed(1) ?? "データなし")}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </details>
            <details>
              <summary>出典</summary>
              {[...sources].map(([id, a]) => (
                <p key={id}>
                  <a href={a.url}>
                    {a.company} · {a.label}
                  </a>
                </p>
              ))}
            </details>
          </>
        ) : remembered.length === 0 ? (
          <p>比較する企業を選んでください。</p>
        ) : (
          <>
            <p>選択中の企業は指数比較の対象外です。実数比較で確認できます。</p>
            {actualOnly.length > 0 && (
              <p className={s.excludedNote} role="note" aria-label="比較対象の注記">
                <span aria-hidden="true">※ </span>
                {actualOnly.map((r) => `${shortName(r.name)}（${r.reason}）`).join("、")}
              </p>
            )}
          </>
        )}
      </div>
      <details>
        <summary>比較対象について</summary>
        <p>4期MAは直近4四半期の移動平均です。ROIC・純利益率・ネットデット/EBITDAは比率の単純平均ではなく、直近4四半期のフロー合計と期首・期末残高から算出します。基準期の値が正で、営業利益・親会社帰属利益・ROIC・純利益率については比較期間中にマイナスの値がない企業を指数比較に表示します。それ以外は実数比較のみに表示します。ネットデット/EBITDAは基準期が正であれば、その後のネットキャッシュ（マイナス）も指数に表示します。基準期が欠測の系列は実数比較で確認できます。</p>
        {rows
          .filter((r) => r.reason)
          .map((r) => (
            <p key={r.id}>
              {r.name} · {r.label}（{r.reason}）
            </p>
          ))}
      </details>
    </section>
  );
}
