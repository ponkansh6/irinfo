import s from "./panel.module.css";
import { Swatch } from "./chart";

type LegendRow = {
  id: string;
  name: string;
  metricLabel?: string;
  color: string;
  dash: string;
  marker: string;
};

const shortName = (name: string) => name.replace("株式会社", "");

export default function ComparisonLegend({ rows }: { rows: readonly LegendRow[] }) {
  if (!rows.length) return null;
  return (
    <ul className={s.legend} aria-label="グラフの凡例" role="list">
      {rows.map((r) => (
        <li key={r.id}>
          <Swatch row={r} />
          <span>{shortName(r.name)}{r.metricLabel ? `（${r.metricLabel}）` : ""}</span>
        </li>
      ))}
    </ul>
  );
}
