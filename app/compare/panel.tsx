"use client";
import { useMemo, useState, useRef, useSyncExternalStore } from "react";
import type { Row } from "@/lib/data/ma-comparison";
import s from "./panel.module.css";
import tabs from "@/components/metric-chart/chart-view-tabs.module.css";
import { type Mode, Chart, period, styleRows, Swatch } from "./chart";
const amount = (n: number | null | undefined) =>
  n == null ? "データなし" : n.toLocaleString("ja-JP");
const change = new Intl.NumberFormat("ja-JP", {
  signDisplay: "exceptZero",
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});
const shortName = (name: string) => name.replace("株式会社", "");
const mobileQuery = "(max-width: 760px)";
function subscribe(listener: () => void) {
  const media = window.matchMedia?.(mobileQuery);
  media?.addEventListener("change", listener);
  return () => media?.removeEventListener("change", listener);
}
export default function Panel({ rows }: { rows: Row[] }) {
  const compact = useSyncExternalStore(
    subscribe,
    () => window.matchMedia?.(mobileQuery).matches ?? false,
    () => false,
  );
  const [mode, setMode] = useState<Mode>("index");
  const actual = mode === "value";
  const sheet = useRef<HTMLDialogElement>(null);
  const valid = useMemo(
    () => styleRows(rows.filter((r) => r.points[0]?.value != null)),
    [rows],
  );
  const metrics = [...new Set(valid.map((r) => r.metric))];
  const initial = valid
    .filter((r) => r.metric === metrics[0])
    .slice(0, 4)
    .map((r) => r.id);
  const [ids, set] = useState(initial),
    [metric, choose] = useState(metrics[0]),
    [unavailable, setUnavailable] = useState<Row[]>([]),
    [query, search] = useState(""),
    [ref, select] = useState<number | null>(null);
  const remembered = valid.filter((r) => ids.includes(r.id));
  const eligible = valid.filter(
    (r) => r.metric === metric && (actual || r.base !== null),
  );
  const selected = eligible.filter((r) => ids.includes(r.id));
  const actualOnly = remembered.filter((r) => r.base === null);
  const choices = eligible.filter(
    (r) =>
      (r.name + (r.ticker ?? ""))
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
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
  const allChecked = choices.every((r) => ids.includes(r.id));
  function toggleAll() {
    const visible = new Set(choices.map((r) => r.id));
    if (allChecked) {
      set(query.trim() ? ids.filter((id) => !visible.has(id)) : []);
      if (!query.trim()) setUnavailable([]);
    } else {
      set([...new Set([...ids, ...visible])]);
    }
  }
  function changeMetric(next: string) {
    choose(next);
    search("");

    const companies = new Map(
      [...remembered, ...unavailable].map((r) => [r.slug, r]),
    );
    const matching = valid.filter(
      (r) => r.metric === next && companies.has(r.slug),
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
        !valid.some((r) => r.slug === company.slug && r.metric === metric),
    )
    .map((company) => shortName(company.name));
  const options = (
    <div className={s.options}>
      <select
        aria-label="指標"
        value={metric}
        onChange={(e) => changeMetric(e.target.value)}
      >
        {metrics.map((m) => (
          <option key={m} value={m}>
              {m}{valid.some((r) => r.metric === m && r.base !== null) ? "" : "（実数比較のみ）"}
            </option>
        ))}
      </select>
      <label className={s.search}>
        企業名・証券コード
        <input
          type="search"
          value={query}
          onChange={(e) => search(e.target.value)}
        />
      </label>
      {excludedNames.length > 0 && (
        <p>
          {excludedNames.join("、")}
          はこの指標で比較できません。
        </p>
      )}
      {choices.length ? (
        <button type="button" onClick={toggleAll}>
          {allChecked ? "全削除" : "全追加"}
        </button>
      ) : (
        <p>該当する企業がありません</p>
      )}
      {query.trim() && choices.length > 0 && (
        <small>検索結果の{choices.length}社が対象</small>
      )}
      {choices.map((r) => (
        <label key={r.id} style={{ color: r.color }}>
          <input
            type="checkbox"
            style={{ accentColor: r.color }}
            checked={ids.includes(r.id)}
            onChange={(e) =>
              set(
                e.target.checked
                  ? [...ids, r.id]
                  : ids.filter((id) => id !== r.id),
              )
            }
          />{" "}
          {compact ? shortName(r.name) : r.name}
        </label>
      ))}
    </div>
  );
  return (
    <section className={s.panel}>
      <div className={s.bar}>
        {compact ? (
          <>
            <button
              className={s.primary}
              onClick={() => sheet.current?.showModal()}
            >
              比較項目を選ぶ（{selected.length}）
            </button>
            <dialog ref={sheet} className={s.sheet} aria-label="比較項目を選ぶ">
              <div className={s.sheetHeader}>
                <strong>比較項目を選ぶ</strong>
                <button onClick={() => sheet.current?.close()}>
                  完了（{selected.length}）
                </button>
              </div>
              {options}
            </dialog>
          </>
        ) : (
          <details className={s.pick}>
            <summary>比較項目を選ぶ</summary>
            {options}
          </details>
        )}
        <div className={tabs.tabs} role="tablist" aria-label="比較方法">
          {(["index", "value"] as const).map((key) => (
            <button
              type="button"
              className={tabs.tab}
              key={key}
              id={"compare-" + key}
              role="tab"
              aria-selected={mode === key}
              tabIndex={mode === key ? 0 : -1}
              aria-controls="compare-panel"
              onClick={() => setMode(key)}
              onKeyDown={(event) => {
                let next: Mode;
                switch (event.key) {
                  case "Home":
                    next = "index";
                    break;
                  case "End":
                    next = "value";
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
                document.getElementById("compare-" + next)?.focus();
              }}
            >
              {key === "index" ? "指数比較" : "実数比較"}
            </button>
          ))}
        </div>
      </div>
      <div
        id="compare-panel"
        role="tabpanel"
        aria-labelledby={"compare-" + mode}
        data-mode={mode}
      >
        {actualOnly.length > 0 && (
          <p>
            {actual
              ? "基準期の4期MAが0以下の企業は、指数と基準比を「—」で表示します。"
              : actualOnly.map((r) => shortName(r.name)).join("、") +
                "は基準期の4期MAが0以下のため、実数比較で確認できます。"}
          </p>
        )}
        {count ? (
          <>
            <h2 className={s.metric}>{metric}</h2>
            <p>
              {actual
                ? "4期移動平均（百万円）"
                : "2024年1〜3月＝100（指数110は＋10%）"}
            </p>
            {compact ? (
              <div className={s.legend}>
                {selected.map((r) => (
                  <span key={r.id}>
                    <Swatch row={r} />
                    {shortName(r.name)}
                  </span>
                ))}
              </div>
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
                      <small>{r.label}</small>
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
            <div className={s.bar}>
              <strong>基準期との比較</strong>
              <select
                aria-label="参照期"
                value={i}
                onChange={(e) => select(Number(e.target.value))}
              >
                {periods.map((k) => (
                  <option key={k} value={k}>
                    {period(k)}
                  </option>
                ))}
              </select>
            </div>
            <div className={s.scroll}>
              <table className={compact ? s.cards : undefined}>
                <caption>4期MA（百万円）と指数</caption>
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
                        <td data-label="基準期">{amount(r.points[0]?.value)}</td>
                        <td data-label="参照期">
                          {actual ? (
                            <b>{amount(p?.value)}</b>
                          ) : (
                            amount(p?.value)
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
                営業費用は売上高・営業収益から営業利益を引いた額です。その他の収益・費用も反映されるため、各社の開示額と異なる場合があります。
              </p>
            )}
            {selected.some((r) => r.key === "ebitda" || r.key === "ebitdaDepreciation") && (
              <p>EBITDAの定義は各社で異なります。NTTは使用権資産の償却を除外、楽天はNon-GAAP営業利益との差額（減価償却費等）、ソフトバンクは除却損を含む加算額、KDDIは減価償却費及び償却費を表示します。KDDIの2025年3月期以前は訂正後EBITDA、2026年3月期以降は調整後EBITDAです。2026年3月期Q1〜Q3の4期MAには両方が混在します。楽天は差額を減価償却費等の加算額として算出し、減価償却費単独とは限りません。ソフトバンクは億円単位の公表値から算出しています。</p>
            )}
            <details>
              <summary>全期間の{actual ? "実数" : "指数"}</summary>
              <div className={s.scroll}>
                <table>
                  <caption>
                    {actual ? "4期MA（百万円）" : "2024年1〜3月＝100"}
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
                              ? amount(r.points[k]?.value)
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
        ) : actualOnly.length ? null : (
          <p>「比較項目を選ぶ」から企業と指標を追加してください。</p>
        )}
      </div>
      <details>
        <summary>比較対象について</summary>
        <p>基準期の4期MAが正なら両方の比較に、0以下なら実数比較のみに表示します。基準期が欠測の系列は表示しません。</p>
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
