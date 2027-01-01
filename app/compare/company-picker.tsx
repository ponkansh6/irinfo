"use client";
import { useRef } from "react";
import s from "./panel.module.css";
import { Swatch } from "./chart";

export type PickerCompany = {
  slug: string;
  name: string;
  ticker?: string;
  color: string;
  dash: string;
  marker: string;
  actualOnly?: boolean;
};

const shortName = (name: string) => name.replace("株式会社", "");

const groups = [
  { label: "通信4社のみ", slugs: ["ntt", "rakuten", "kddi", "softbank"] },
  { label: "日立・NEC・富士通のみ", slugs: ["hitachi", "nec", "fujitsu"] },
];

export default function CompanyPicker({
  idPrefix,
  compact,
  companies,
  selectedSlugs,
  selectedCount,
  query,
  onQueryChange,
  onToggle,
  onToggleAll,
  onReplace,
  unavailableNames = [],
}: {
  idPrefix: string;
  compact: boolean;
  companies: readonly PickerCompany[];
  selectedSlugs: readonly string[];
  selectedCount: number;
  query: string;
  onQueryChange: (query: string) => void;
  onToggle: (slug: string, checked: boolean) => void;
  onToggleAll: (visibleSlugs: string[], allChecked: boolean) => void;
  onReplace: (slugs: string[]) => void;
  unavailableNames?: readonly string[];
}) {
  const sheet = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const term = query.normalize("NFKC").trim().toLowerCase();
  const choices = companies.filter(({ name, ticker, slug }) =>
    [name, ticker, slug].some((value) => value?.normalize("NFKC").toLowerCase().includes(term)),
  );
  const allChecked = choices.length > 0 && choices.every((c) => selectedSlugs.includes(c.slug));
  const anyChecked = choices.some((c) => selectedSlugs.includes(c.slug));
  const label = `企業を選ぶ（${selectedCount}社）`;
  const presets = term ? [] : groups.filter(({ slugs }) =>
    slugs.every((slug) => companies.some((company) => company.slug === slug)),
  );
  const visibleSlugs = choices.map((company) => company.slug);
  const options = (
    <div className={s.options}>
      <div className={s.pickerTools}>
        <label className={s.search}>
          企業名・証券コード
          <input
            type="search"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
          />
        </label>
        {choices.length > 0 && (
          <div className={s.bulk}>
            <button type="button" disabled={allChecked} onClick={() => onToggleAll(visibleSlugs, false)}>
              全追加
            </button>
            <button type="button" disabled={!anyChecked} onClick={() => onToggleAll(visibleSlugs, true)}>
              全削除
            </button>
          </div>
        )}
        {presets.length > 0 && (
          <div className={s.presets}>
            {presets.map(({ label, slugs }) => (
              <button key={label} type="button" onClick={() => onReplace(slugs)}>
                {label}
              </button>
            ))}
          </div>
        )}
      </div>
      {unavailableNames.length > 0 && (
        <p>{unavailableNames.join("、")}はこの指標で比較できません。</p>
      )}
      <div role="status" aria-label="企業の検索結果" className={s.searchStatus}>
        {!choices.length ? "該当する企業がありません" : term && `検索結果の${choices.length}社が対象`}
      </div>
      <div className={s.companyGrid}>
        {choices.map((company) => {
          const codeId = `${idPrefix}-ticker-${company.slug}`;
          return (
            <label key={company.slug} style={{ color: company.color }}>
              <input
                type="checkbox"
                style={{ accentColor: company.color }}
                checked={selectedSlugs.includes(company.slug)}
                aria-describedby={company.ticker ? codeId : undefined}
                onChange={(e) => onToggle(company.slug, e.target.checked)}
              />
              <span>
                {compact ? shortName(company.name) : company.name}
                <span className={s.companyMeta}>
                  <Swatch row={company} />
                  {company.ticker && <span id={codeId} aria-hidden="true">{company.ticker}</span>}
                </span>
                {company.actualOnly && <small>（実数比較のみ）</small>}
              </span>
            </label>
          );
        })}
      </div>
    </div>
  );
  if (compact) {
    return (
      <>
        <button
          ref={opener}
          type="button"
          className={s.primary}
          aria-label={label}
          aria-haspopup="dialog"
          onClick={() => {
            const dialog = sheet.current;
            if (dialog && !dialog.open) dialog.showModal?.();
          }}
        >
          企業 {selectedCount}社
          <span aria-hidden="true" className={s.chevron}>⌄</span>
        </button>
        <dialog
          ref={sheet}
          className={s.sheet}
          aria-label="企業を選ぶ"
          onClose={() => opener.current?.focus()}
        >
          <div className={s.sheetHeader}>
            <strong>企業を選ぶ</strong>
            <button type="button" onClick={() => sheet.current?.close?.()}>
              完了（{selectedCount}社）
            </button>
          </div>
          {options}
        </dialog>
      </>
    );
  }
  return (
    <details className={s.pick} id={`${idPrefix}-company-picker`}>
      <summary>{label}</summary>
      {options}
    </details>
  );
}
