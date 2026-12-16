"use client";
import { useMemo, useState, useRef, useSyncExternalStore } from "react";
import type { Row } from "@/lib/data/ma-comparison";
import s from "./panel.module.css";
import { Chart, period, styleRows, Swatch } from "./chart";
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
  const sheet = useRef<HTMLDialogElement>(null);
  const valid = useMemo(
    () => styleRows(rows.filter((r) => r.base !== null)),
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
    [adding, setAdding] = useState(false),
    [query, search] = useState(""),
    [ref, select] = useState<number | null>(null);
  const selected = ids.map((id) => valid.find((r) => r.id === id)!);
  const choices = valid.filter(
    (r) =>
      r.metric === metric &&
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
  const commonMetric = selected.every((r) => r.metric === selected[0].metric)
    ? selected[0]?.metric
    : null;
  function changeMetric(next: string) {
    choose(next);
    search("");
    if (adding) return;
    const companies = new Map(
      [...selected, ...unavailable].map((r) => [r.slug, r]),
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
      <label className={s.addMode}>
        <input
          type="checkbox"
          checked={adding}
          onChange={(event) => setAdding(event.target.checked)}
        />
        現在の比較に追加する
      </label>
      <select
        aria-label="指標"
        value={metric}
        onChange={(e) => changeMetric(e.target.value)}
      >
        {metrics.map((m) => (
          <option key={m}>{m}</option>
        ))}
      </select>
      {!adding && selected.some((r) => r.metric !== metric) && (
        <button onClick={() => changeMetric(metric)}>この指標だけを表示</button>
      )}
      <input
        type="search"
        placeholder="企業名・証券コード"
        aria-label="企業名・証券コード"
        value={query}
        onChange={(e) => search(e.target.value)}
      />
      {!adding && excludedNames.length > 0 && (
        <p>
          {excludedNames.join("、")}
          はこの指標で比較できません。
        </p>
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
      {choices.length ? (
        <button
          onClick={() =>
            set([...new Set([...ids, ...choices.map((r) => r.id)])])
          }
        >
          表示中の企業をすべて追加
        </button>
      ) : (
        <p>該当する企業がありません</p>
      )}
    </div>
  );
  const actions = (
    <>
      {" "}
      <button
        onClick={() => {
          set([]);
          setUnavailable([]);
        }}
      >
        全解除
      </button>
      <button
        onClick={() => {
          set(initial);
          setUnavailable([]);
          select(null);
          choose(metrics[0]);
          setAdding(false);
          search("");
        }}
      >
        初期表示に戻す
      </button>
    </>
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
            <dialog
              onClose={() => setAdding(false)}
              ref={sheet}
              className={s.sheet}
              aria-label="比較項目を選ぶ"
            >
              <div className={s.sheetHeader}>
                <strong>比較項目を選ぶ</strong>
                <button onClick={() => sheet.current?.close()}>
                  完了（{selected.length}）
                </button>
              </div>
              {options}
              <div className={s.bar}>{actions}</div>
            </dialog>
          </>
        ) : (
          <>
            <details
              className={s.pick}
              onToggle={(e) => {
                if (!e.currentTarget.open) setAdding(false);
              }}
            >
              <summary>比較項目を選ぶ</summary>
              {options}
            </details>
            {actions}
          </>
        )}
      </div>
      {count ? (
        <>
          {compact ? (
            <>
              <strong>{commonMetric ?? "比較中の項目"}</strong>
              <div className={s.legend}>
                {selected.map((r) => (
                  <span key={r.id}>
                    <Swatch row={r} />
                    {shortName(r.name)}
                    {!commonMetric && <small>{r.label}</small>}
                  </span>
                ))}
              </div>
            </>
          ) : (
            <div className={s.bar}>
              {selected.map((r, j) => (
                <button
                  key={r.id}
                  onClick={() => set(ids.filter((id) => id !== r.id))}
                  aria-label={r.name + r.label + "を外す"}
                >
                  <Swatch row={r} /> {j + 1}
                  {r.name} · {r.label} ×
                </button>
              ))}
            </div>
          )}
          <Chart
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
                      <td data-label="基準期">{amount(r.base)}</td>
                      <td data-label="参照期">{amount(p?.value)}</td>
                      <td data-label="指数">
                        <b>{p?.index.toFixed(1) ?? "—"}</b>
                      </td>
                      <td data-label="基準比">
                        {p ? change.format(p.index - 100) + "%" : "—"}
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
          {selected.some((r) => r.key === "operatingCashFlow") && (
            <p>営業CFは金融事業の預金・貸出やNTTの銀行連結の影響を受けます。</p>
          )}
          {selected.some((r) => r.key === "adjusted") && (
            <p>
              参考値。NTTは営業債権等・端末割賦債権と銀行連結後の貸出金・預金・借入金、楽天は営業債権と銀行・カード・証券の6項目を控除しています。
            </p>
          )}
          <details>
            <summary>全期間の指数</summary>
            <div className={s.scroll}>
              <table>
                <caption>2024年1〜3月＝100</caption>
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
                          {r.points[k]?.index.toFixed(1) ?? "データなし"}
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
      ) : (
        <p>「比較項目を選ぶ」から企業と指標を追加してください。</p>
      )}
      <details>
        <summary>比較対象について</summary>
        <p>基準期の4期MAが正の共通指標を掲載しています。</p>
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
