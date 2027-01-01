import s from "./panel.module.css";

export default function ReferencePeriod({ title, unit, values, current, format, onChange }: {
  title: string;
  unit: "四半期" | "年度";
  values: readonly number[];
  current: number;
  format: (value: number) => string;
  onChange: (value: number) => void;
}) {
  const label = unit === "年度" ? "参照年度" : "参照期";
  const index = values.indexOf(current);
  function step(offset: -1 | 1) {
    const value = values[index + offset];
    const name = (offset < 0 ? "前の" : "次の") + unit;
    return (
      <button type="button" disabled={value == null} aria-label={name} title={name}
        onClick={() => onChange(value)}>
        <svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="none">
          <path d={offset < 0 ? "M12.5 4 6.5 10l6 6" : "M7.5 4l6 6-6 6"}
            stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
    );
  }
  return (
    <div className={s.bar}>
      <strong>{title}</strong>
      <div className={s.stepper}>
        {step(-1)}
        <select aria-label={label} value={current} onChange={(e) => onChange(Number(e.target.value))}>
          {values.map((value) => <option key={value} value={value}>{format(value)}</option>)}
        </select>
        {step(1)}
      </div>
      <span className={s.announcement} role="status">{label} {format(current)}</span>
    </div>
  );
}
