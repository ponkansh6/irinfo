"use client";

import { useEffect, useRef, useState } from "react";
import type { FcfSeries } from "@/lib/data/quarterly";
import { formatAmount } from "@/lib/format/number";
import {
  formatCompactTick,
  formatTick,
  getQuarterlyAxisScale,
} from "./quarterly-chart";
import styles from "./fcf-chart.module.css";

type FcfChartProps = {
  series: FcfSeries<string>;
};

const VIEW_WIDTH = 720;
const VIEW_HEIGHT = 340;
const PLOT_LEFT = 64;
const PLOT_RIGHT = 656;
const PLOT_TOP = 96;
const PLOT_BOTTOM = 276;
const BAR_WIDTH = 13;
const BAR_GAP = 2;
const GROUP_GAP = 18;
const QUARTER_LABELS = ["Q1", "Q2", "Q3", "Q4"] as const;

export function FcfChart({ series }: FcfChartProps) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const [isScrollable, setIsScrollable] = useState(false);
  const allValues = series.points.flatMap((point) => [
    point.value,
    point.operatingCashFlow,
    -point.capitalExpenditures,
  ]);
  const { lowerBound, upperBound, ticks } = getQuarterlyAxisScale(allValues);
  const plotHeight = PLOT_BOTTOM - PLOT_TOP;
  const yOf = (value: number) =>
    PLOT_BOTTOM -
    ((value - lowerBound) / (upperBound - lowerBound)) * plotHeight;
  const zeroY = yOf(0);
  const formatValue = (value: number) => formatAmount(value, series.unit);

  const yearGroups = series.chart?.yearGroups ?? [
    { label: "2024", suffix: "年度", startIndex: 0, endIndex: 4 },
    { label: "2025", suffix: "年度", startIndex: 4, endIndex: 8 },
    { label: "2026", suffix: "年度", startIndex: 8, endIndex: series.points.length },
  ];
  const latestNote = series.latestNote ?? series.chart?.latestNote ?? "2026年度はQ2まで公表済み";
  const rangeLabel = series.chart?.rangeLabel ?? "2024年度Q1〜2026年度Q2";
  const slotWidth =
    (PLOT_RIGHT - PLOT_LEFT - GROUP_GAP * (yearGroups.length - 1)) / series.points.length;

  const description = [
    `営業CFと設備投資額を棒で、FCFを線と点で表示。設備投資額は元の正負を保ち、図では算出に使う額の符号を反転しています`,
    `単位は${series.unit}。${series.note}は累計値の差し引きで算出しています`,
    "各期の元の値は続く表で確認できます",
  ].join("。");

  const polylinePoints = series.points
    .map((point, index) => {
      const groupIndex = yearGroups.findIndex(
        (group) => index >= group.startIndex && index < group.endIndex,
      );
      const x =
        PLOT_LEFT +
        slotWidth * index +
        GROUP_GAP * groupIndex +
        slotWidth / 2;
      const y = yOf(point.value);
      return `${x},${y}`;
    })
    .join(" ");

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) {
      return;
    }

    const updateScrollability = () => {
      const isWideViewport =
        window.matchMedia?.("(min-width: 481px)").matches ??
        window.innerWidth >= 481;
      setIsScrollable(
        isWideViewport && viewport.scrollWidth > viewport.clientWidth,
      );
    };

    updateScrollability();
    const resizeObserver =
      typeof ResizeObserver === "undefined"
        ? undefined
        : new ResizeObserver(updateScrollability);
    resizeObserver?.observe(viewport);
    window.addEventListener("resize", updateScrollability);

    return () => {
      resizeObserver?.disconnect();
      window.removeEventListener("resize", updateScrollability);
    };
  }, []);

  return (
    <figure className={styles.figure}>
      <h3 className={styles.title}>{series.label}</h3>
      <p className={styles.latestPeriodNote}>{latestNote}</p>
      <div
        ref={viewportRef}
        className={styles.chartViewport}
        role={isScrollable ? "region" : undefined}
        aria-label={isScrollable ? `${series.label}のグラフ` : undefined}
        aria-describedby={isScrollable ? `fcf-chart-${series.key}-scroll-hint` : undefined}
        tabIndex={isScrollable ? 0 : undefined}
      >
        <p id={`fcf-chart-${series.key}-scroll-hint`} className={styles.scrollHint}>
          グラフは横にスクロールできます
        </p>
        <svg
          className={styles.chart}
          viewBox={`0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`}
          role="img"
          focusable="false"
        >
          <title>{`${series.label}の${rangeLabel}四半期別推移`}</title>
          <desc>{description}</desc>

          {/* 凡例 */}
          <g transform={`translate(${PLOT_LEFT}, 18)`} className={styles.legend}>
            <g transform="translate(0, 0)">
              <rect x="0" y="0" width="10" height="10" rx="2" className={styles.legendOp} />
              <text x="14" y="9" className={styles.legendText}>営業CF</text>
            </g>
            <g className={styles.legendInvesting} transform="translate(80, 0)">
              <rect x="0" y="0" width="10" height="10" rx="2" className={styles.legendInv} />
              <text x="14" y="9" className={styles.legendText}>設備投資</text>
            </g>
            <g className={styles.legendFcf} transform="translate(168, 0)">
              <line x1="0" y1="5" x2="12" y2="5" className={styles.legendLine} />
              <circle cx="6" cy="5" r="3" className={styles.legendMarker} />
              <text x="18" y="9" className={styles.legendText}>FCF</text>
            </g>
          </g>

          <text className={styles.unitLabel} x={PLOT_LEFT} y={VIEW_HEIGHT - 2}>
            （{series.unit}）
          </text>
          {yearGroups.map((group, groupIndex) => {
            const count = group.endIndex - group.startIndex;
            const center =
              PLOT_LEFT +
              slotWidth * (group.startIndex + (count - 1) / 2) +
              GROUP_GAP * groupIndex;
            const suffix = group.suffix ?? "年度";
            return (
              <text
                key={group.label}
                className={styles.groupLabel}
                x={center}
                y={52}
                textAnchor="middle"
              >
                {group.label}{suffix}
              </text>
            );
          })}
          {ticks.map((tick) => {
            const y = yOf(tick);
            return (
              <g key={tick}>
                <line
                  className={tick === 0 ? styles.baseline : styles.grid}
                  x1={PLOT_LEFT}
                  x2={PLOT_RIGHT}
                  y1={y}
                  y2={y}
                />
                <text
                  className={styles.tickLabel}
                  x={PLOT_LEFT - 8}
                  y={y + 4}
                  textAnchor="end"
                >
                  {formatTick(tick)}
                </text>
                <text
                  className={styles.tickLabelCompact}
                  x={PLOT_LEFT - 2}
                  y={y + 4}
                  textAnchor="end"
                >
                  {formatCompactTick(tick)}
                </text>
              </g>
            );
          })}
          {yearGroups.slice(0, -1).map((group, index) => {
            const x =
              PLOT_LEFT +
              slotWidth * group.endIndex +
              GROUP_GAP * (index + 1) -
              GROUP_GAP / 2;
            return (
              <line
                key={group.label}
                className={styles.separator}
                x1={x}
                x2={x}
                y1={PLOT_TOP - 8}
                y2={PLOT_BOTTOM + 4}
              />
            );
          })}
          {series.points.map((point, index) => {
            const groupIndex = yearGroups.findIndex(
              (group) => index >= group.startIndex && index < group.endIndex,
            );
            const yearGroup = yearGroups[groupIndex];
            const quarterIndex = index - yearGroup.startIndex;
            const slotX =
              PLOT_LEFT +
              slotWidth * index +
              GROUP_GAP * groupIndex;

            const totalGroupWidth = BAR_WIDTH * 2 + BAR_GAP;
            const opX = slotX + (slotWidth - totalGroupWidth) / 2;
            const invX = opX + BAR_WIDTH + BAR_GAP;

            const opY = yOf(point.operatingCashFlow);
            const opTop = Math.min(opY, zeroY);
            const opHeight = Math.abs(opY - zeroY);

            const capExY = yOf(-point.capitalExpenditures);
            const capExTop = Math.min(capExY, zeroY);
            const capExHeight = Math.abs(capExY - zeroY);

            const shortLabel = QUARTER_LABELS[quarterIndex];

            return (
              <g key={point.periodId}>
                <rect
                  className={`${point.operatingCashFlow >= 0 ? styles.barOpPositive : styles.barOpNegative} ${styles.barOperating}`}
                  x={opX}
                  y={opTop}
                  width={BAR_WIDTH}
                  height={opHeight}
                  rx="2"
                />
                <rect
                  className={styles.barInvesting}
                  x={invX}
                  y={capExTop}
                  width={BAR_WIDTH}
                  height={capExHeight}
                  rx="2"
                />
                <text
                  className={styles.yearTickLabel}
                  x={slotX + slotWidth / 2}
                  y={PLOT_BOTTOM + 18}
                  textAnchor="middle"
                >
                  {yearGroup.label}
                </text>
                <text
                  className={styles.quarterLabel}
                  x={slotX + slotWidth / 2}
                  y={PLOT_BOTTOM + 34}
                  textAnchor="middle"
                >
                  {QUARTER_LABELS[quarterIndex]}
                </text>
                <text
                  className={styles.shortLabel}
                  x={slotX + slotWidth / 2}
                  y={PLOT_BOTTOM + 26}
                  textAnchor="middle"
                >
                  {shortLabel}
                </text>
              </g>
            );
          })}
          <polyline className={styles.line} points={polylinePoints} />
          {series.points.map((point, index) => {
            const groupIndex = yearGroups.findIndex(
              (group) => index >= group.startIndex && index < group.endIndex,
            );
            const x =
              PLOT_LEFT +
              slotWidth * index +
              GROUP_GAP * groupIndex +
              slotWidth / 2;
            const y = yOf(point.value);
            return (
              <circle
                key={`marker-${point.periodId}`}
                className={styles.marker}
                cx={x}
                cy={y}
                r={4}
              />
            );
          })}
        </svg>
      </div>
      <figcaption className={styles.caption}>
        FCFは営業CFから設備投資額を差し引いて算出。設備投資の棒は算出に使う設備投資額の符号を反転して表示。
      </figcaption>
      <div className={styles.visuallyHidden}>
        <table>
          <caption>
            {series.label}の四半期別推移（{rangeLabel}、単位: {series.unit}）。
            {series.note}（累計値の差し引きで算出）
          </caption>
          <thead>
            <tr>
              <th scope="col">四半期</th>
              <th scope="col">営業CF</th>
              <th scope="col">設備投資額</th>
              <th scope="col">FCF</th>
            </tr>
          </thead>
          <tbody>
            {series.points.map((point) => (
              <tr key={point.periodId}>
                <th scope="row">{point.label}</th>
                <td>{formatValue(point.operatingCashFlow)}</td>
                <td>{formatValue(point.capitalExpenditures)}</td>
                <td>{formatValue(point.value)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  );
}
