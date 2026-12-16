import type { Row } from "@/lib/data/ma-comparison";
import s from "./panel.module.css";
const colors = [
  "#2454de",
  "#a13e28",
  "#007369",
  "#7638a5",
  "#82580e",
  "#304563",
];
export const period = (i: number) =>
  Math.floor(2024 + i / 4) +
  "年" +
  ((i % 4) * 3 + 1) +
  "〜" +
  ((i % 4) * 3 + 3) +
  "月";
const dashes = ["", "9 3", "4 3", "12 3 2 3"];
const markers = [
  "M-4 0a4 4 0 1 0 8 0a4 4 0 1 0 -8 0",
  "M-4 -4h8v8h-8Z",
  "M0 -5L5 0L0 5L-5 0Z",
  "M0 -5L5 4H-5Z",
];

// Allocate styles against the full catalog, never the selection order.
export function styleRows(rows: Row[]) {
  const keys = [...new Set(rows.map((r) => r.key))];
  const slots = new Map(
    keys
      .flatMap((key) => rows.filter((r) => r.key === key))
      .map((r, i) => [r.id, i]),
  );
  return rows.map((row) => {
    const slot = slots.get(row.id)!;
    const group = Math.floor(slot / colors.length);
    return {
      ...row,
      color: colors[slot % colors.length],
      dash: dashes[(slot + group) % dashes.length],
      marker:
        markers[(slot + Math.floor(group / dashes.length)) % markers.length],
    };
  });
}
type StyledRow = ReturnType<typeof styleRows>[number];

export function Swatch({ row }: { row: StyledRow }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 38 14"
      width="38"
      height="14"
      style={{ verticalAlign: "middle" }}
    >
      <line
        x1="0"
        x2="38"
        y1="7"
        y2="7"
        stroke={row.color}
        strokeWidth="2.6"
        strokeDasharray={row.dash}
      />
      <path d={row.marker} fill={row.color} transform="translate(19 7)" />
    </svg>
  );
}
export function Chart({
  rows,
  count,
  compact,
  current,
  select,
}: {
  rows: StyledRow[];
  count: number;
  compact: boolean;
  current: number;
  select: (i: number) => void;
}) {
  const values = rows.flatMap((r) => r.points.map((p) => p?.index ?? 100));
  const low = Math.min(100, ...values),
    high = Math.max(100, ...values);
  const step =
    Math.pow(10, Math.floor(Math.log10(Math.max(1, high - low)))) / 2;
  const min = Math.floor((low - 0.1 * step) / step) * step,
    max = Math.ceil((high + 0.1 * step) / step) * step;
  const plotWidth = compact ? 270 : Math.max(840, (count - 1) * 84);
  const interval = plotWidth / Math.max(1, count - 1);
  const x = (i: number) => (compact ? 52 : 68) + i * interval;
  const guides = low < 0 ? [0, 100] : [100];
  const y = (v: number) => 24 + (240 * (max - v)) / (max - min);
  const ticks = Array.from(
    { length: 6 },
    (_, i) => min + (i * (max - min)) / 5,
  ).filter((v) => guides.every((g) => Math.abs(v - g) > (max - min) / 12));
  return (
    <div className={s.scroll}>
      <svg
        role="img"
        viewBox={`0 0 ${compact ? 338 : plotWidth + 122} ${compact ? 306 : 326}`}
        style={
          compact
            ? { maxWidth: 500, marginInline: "auto" }
            : { minWidth: (plotWidth + 122) * 0.8 }
        }
        aria-label={"4期MA指数 " + rows.map((r) => r.name + r.label).join("、")}
      >
        <title>2024年1〜3月＝100</title>
        <desc>各期の指数は下の全期間の表で確認できます。</desc>
        {[...ticks, ...guides].map((v) => (
          <g key={v}>
            <line
              x1={compact ? 46 : 60}
              x2={plotWidth + (compact ? 60 : 80)}
              y1={y(v)}
              y2={y(v)}
              strokeWidth={v === 0 ? 1.6 : 1}
              stroke={guides.includes(v) ? "#53647b" : "#d4dce8"}
              strokeDasharray={v === 100 ? "5 4" : undefined}
            />
            <text x={compact ? 40 : 52} y={y(v) + 5} textAnchor="end">
              {+v.toFixed(2)}
            </text>
          </g>
        ))}
        <line
          x1={x(current)}
          x2={x(current)}
          y1="12"
          y2="270"
          stroke="#899bb8"
        />
        {rows.map((r) => (
          <g key={r.id} fill={r.color}>
            <path
              d={r.points
                .map((p, i) =>
                  p
                    ? (r.points[i - 1] ? "L" : "M") + x(i) + " " + y(p.index)
                    : "",
                )
                .join(" ")}
              fill="none"
              stroke={r.color}
              strokeWidth="2.6"
              strokeDasharray={r.dash}
            />
            {r.points.map(
              (p, i) =>
                p && (
                  <path
                    key={i}
                    d={r.marker}
                    transform={`translate(${x(i)} ${y(p.index)}) scale(${i === current ? 1.5 : 1})`}
                    style={{ stroke: "white", strokeWidth: 1 }}
                  />
                ),
            )}
          </g>
        ))}
        {Array.from({ length: count }, (_, i) => (
          <g key={i}>
            {compact ? (
              i % (4 * Math.ceil(count / 16)) === 0 && (
                <text x={x(i)} y="292" textAnchor="middle">
                  {2024 + i / 4}
                </text>
              )
            ) : (
              <>
                <text x={x(i)} y="289" textAnchor="middle">
                  {period(i).split("年")[1]}
                </text>
                {i % 4 === 0 && (
                  <text x={x(i)} y="312" textAnchor="middle">
                    {2024 + i / 4}
                  </text>
                )}
              </>
            )}
            <rect
              x={x(i) - interval / 2}
              width={interval}
              height="315"
              fill="transparent"
              onClick={() => select(i)}
              onPointerEnter={(event) => {
                if (event.pointerType === "mouse") select(i);
              }}
            />
          </g>
        ))}
      </svg>
    </div>
  );
}
