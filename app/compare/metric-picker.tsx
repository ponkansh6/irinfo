"use client";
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
}: {
  name: string;
  value: string;
  options: readonly MetricOption[];
  onChange: (key: string) => void;
}) {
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
