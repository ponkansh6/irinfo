"use client";
import { useRef } from "react";
import s from "./panel.module.css";

export type MetricOption = {
  key: string;
  label: string;
  shortLabel?: string;
  actualOnly?: boolean;
};

export default function MetricPicker({
  name,
  value,
  options,
  onChange,
  compact = false,
}: {
  name: string;
  value: string;
  options: readonly MetricOption[];
  onChange: (key: string) => void;
  compact?: boolean;
}) {
  const sheet = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  if (compact) {
    const current = options.find((option) => option.key === value);
    return (
      <>
        <h2 className={s.metricHeading}>
          <button
            ref={opener}
            type="button"
            className={s.metricHeadingButton}
            aria-haspopup="dialog"
            onClick={() => {
              const dialog = sheet.current;
              if (dialog && !dialog.open) dialog.showModal?.();
            }}
          >
            {current?.label ?? ""}
            <span aria-hidden="true" className={s.chevron}>⌄</span>
          </button>
        </h2>
        <dialog
          ref={sheet}
          className={s.sheet}
          aria-label="指標を選ぶ"
          onClose={() => opener.current?.focus()}
        >
          <div className={s.sheetHeader}>
            <strong>指標を選ぶ</strong>
            <button type="button" onClick={() => sheet.current?.close?.()}>
              閉じる
            </button>
          </div>
          <div className={s.metricSheetOptions}>
            {options.map((option) => {
              const selected = option.key === value;
              return (
                <button
                  key={option.key}
                  type="button"
                  className={s.metricSheetOption}
                  aria-pressed={selected}
                  onClick={() => {
                    if (!selected) onChange(option.key);
                    sheet.current?.close?.();
                  }}
                >
                  <span className={s.metricSheetLabel}>
                    {option.label}
                    {option.actualOnly ? <small>実数比較のみ</small> : null}
                  </span>
                  {selected ? <span aria-hidden="true" className={s.metricCheck}>✓</span> : null}
                </button>
              );
            })}
          </div>
        </dialog>
      </>
    );
  }
  return (
    <fieldset className={s.metricPicker}>
      <legend>指標</legend>
      <div className={s.metricGrid}>
        {options.map((option) => {
          const selected = option.key === value;
          return (
            <label
              key={option.key}
              className={selected ? `${s.metricOption} ${s.metricOptionSelected}` : s.metricOption}
            >
              <input
                type="radio"
                name={name}
                value={option.key}
                checked={selected}
                aria-label={option.actualOnly ? `${option.label}（実数比較のみ）` : option.label}
                onChange={() => onChange(option.key)}
              />
              <span aria-hidden="true" className={s.metricCheck}>{selected ? "✓" : ""}</span>
              <span className={s.metricLabel}>
                <span className={s.metricLabelFull}>{option.label}</span>
                <span className={s.metricLabelShort}>{option.shortLabel ?? option.label}</span>
                {option.actualOnly ? <small>実数比較のみ</small> : null}
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
