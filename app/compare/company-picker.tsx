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
  const options = (
    <div className={s.options}>
      <label className={s.search}>
        企業名・証券コード
        <input
          type="search"
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
        />
      </label>
      {unavailableNames.length > 0 && (
        <p>{unavailableNames.join("、")}はこの指標で比較できません。</p>
      )}
      {choices.length ? (
        <>
          {anyChecked && <button type="button" onClick={() => onToggleAll(choices.map((c) => c.slug), true)}>全削除</button>}
          {!allChecked && <button type="button" onClick={() => onToggleAll(choices.map((c) => c.slug), false)}>全追加</button>}
        </>
      ) : (
        <p>該当する企業がありません</p>
      )}
      {query.trim() && choices.length > 0 && (
        <small>検索結果の{choices.length}社が対象</small>
      )}
      {choices.map((company) => (
        <label key={company.slug} style={{ color: company.color }}>
          <input
            type="checkbox"
            style={{ accentColor: company.color }}
            checked={selectedSlugs.includes(company.slug)}
            onChange={(e) => onToggle(company.slug, e.target.checked)}
          />{" "}
          <Swatch row={company} />{" "}
          {compact ? shortName(company.name) : company.name}
          {company.actualOnly ? "（実数比較のみ）" : ""}
        </label>
      ))}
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
