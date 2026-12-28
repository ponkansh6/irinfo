"use client";

import { useState } from "react";
import type {
  NonGaapOperatingIncome,
  QuarterlyChartSeries,
  QuarterlyMovingAveragePoint,
} from "@/lib/data/quarterly";
import { formatAmount } from "@/lib/format/number";
import { ChartViewTabs, type ChartViewMode } from "./chart-view-tabs";
import {
  formatCompactTick,
  formatTick,
  getQuarterlyAxisScale,
} from "./quarterly-axis";
import styles from "./quarterly-chart.module.css";
import motionStyles from "./chart-motion.module.css";
import { useChartVisibility } from "./use-chart-visibility";
import { useAxisTransition } from "./use-axis-transition";

export { formatCompactTick, formatTick, getQuarterlyAxisScale } from "./quarterly-axis";

type QuarterlyChartProps = {
  series: QuarterlyChartSeries<string>;
  movingAveragePoints?: readonly QuarterlyMovingAveragePoint<string>[];
  includeMethodology?: boolean;
  nonGaap?: NonGaapOperatingIncome;
};

const VIEW_WIDTH = 720;
const VIEW_HEIGHT = 276;
const PLOT_LEFT = 64;
const PLOT_RIGHT = 656;
const PLOT_TOP = 44;
const PLOT_BOTTOM = 220;
const BAR_WIDTH = 40;
const GROUP_GAP = 18;
const QUARTER_LABELS = ["Q1", "Q2", "Q3", "Q4"] as const;

function retrievedAtLabel(retrievedAt?: string, sourceName = "有価証券報告書") {
  if (!retrievedAt) return `${sourceName}（2026年12月28日取得）`;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(retrievedAt);
  return match
    ? `${sourceName}（${match[1]}年${Number(match[2])}月${Number(match[3])}日取得）`
    : `${sourceName}（${retrievedAt}取得）`;
}

export function QuarterlyChart({
  series,
  movingAveragePoints,
  includeMethodology = true,
  nonGaap,
}: QuarterlyChartProps) {
  const annualOnly = series.annual && !series.points.length;
  const [mode, setMode] = useState<ChartViewMode>(annualOnly ? "annual" : "quarterly");
  const annual = mode === "annual" ? series.annual : undefined;
  const hasTabs = Boolean(series.annual || movingAveragePoints?.length);
  const [svgElement, setSvgElement] = useState<SVGSVGElement | null>(null);
  useChartVisibility(svgElement);
  const availableMovingAveragePoints = movingAveragePoints?.length
    ? movingAveragePoints
    : undefined;
  const isMovingAverage = mode === "moving-average" && availableMovingAveragePoints !== undefined;
  const nonGaapPoints = mode === "non-gaap" ? nonGaap?.points : undefined;
  const isNonGaap = nonGaapPoints !== undefined;
  const displayPoints = annual?.points ?? nonGaapPoints ?? (isMovingAverage ? availableMovingAveragePoints : series.points);
  const values = displayPoints.flatMap((point) =>
    point.value === null ? [] : [point.value],
  );
  const targetAxis = getQuarterlyAxisScale(values.length ? values : [0]);
  const { axis, animateMarks } = useAxisTransition(targetAxis, mode);
  const { lowerBound, upperBound, ticks } = axis;
  const plotHeight = PLOT_BOTTOM - PLOT_TOP;
  const yOf = (value: number) =>
    PLOT_BOTTOM -
    ((value - lowerBound) / (upperBound - lowerBound)) * plotHeight;
  const zeroY = yOf(0);
  const formatValue = (value: number) =>
    formatAmount(value, series.unit, {
      fractionDigits: isMovingAverage && !Number.isInteger(value) ? 2 : undefined,
    });

  const yearGroups = annual
    ? [{ label: "年間", suffix: "", startIndex: 0, endIndex: displayPoints.length }]
    : series.chart?.yearGroups ?? [
    { label: "2024", suffix: "年度", startIndex: 0, endIndex: 4 },
    { label: "2025", suffix: "年度", startIndex: 4, endIndex: 8 },
    { label: "2026", suffix: "年度", startIndex: 8, endIndex: series.points.length },
  ];
  const latestNote = series.latestNote ?? series.chart?.latestNote ?? "2026年度はQ2まで公表済み";
  const rangeLabel = annual
    ? displayPoints.length
      ? `${displayPoints[0].label ?? "—"}〜${displayPoints.at(-1)?.label ?? "—"}`
      : ""
    : series.chart?.rangeLabel ?? "2024年度Q1〜2026年度Q2";
  const annualAllMissing = annualOnly && series.annual!.points.every((p) => p.value === null);
  const chartId = `quarterly-chart-${series.key}`;
  const pointIndexByPeriod = new Map(
    series.points.map((point, index) => [point.periodId, index]),
  );
  const slotWidth =
    (PLOT_RIGHT - PLOT_LEFT - GROUP_GAP * (yearGroups.length - 1)) / displayPoints.length;

  const description = [
    ...(isNonGaap && nonGaap ? [`${nonGaap.label}営業利益`] : []),
    ...displayPoints.map(
      (point) =>
        `${point.label}: ${point.value === null ? (isNonGaap ? "開示なし" : "データなし") : formatValue(point.value)}`,
    ),
    `単位: ${series.unit}`,
    annual
      ? `算出方法: ${annual.note}`
      : isNonGaap && nonGaap
        ? `算出方法: ${nonGaap.note}`
        : isMovingAverage
          ? "算出方法: 直近4四半期の単独実績の平均値"
          : includeMethodology
            ? `算出方法: ${series.note}`
            : null,
    includeMethodology && !annual ? latestNote : null,
  ].filter((item): item is string => item !== null).join("。");

  return (
    <figure id={`${series.key}-chart`} className={styles.figure}>
      <h3 className={styles.title}>{series.label}</h3>
      {hasTabs ? (
        <ChartViewTabs
          id={chartId}
          label={series.label}
          annual={annualOnly ? "only" : series.annual ? "additional" : undefined}
          selectedMode={mode}
          onModeChange={setMode}
          nonGaapLabel={nonGaap?.label}
        />
      ) : null}
      {annual ? (
        <>
          <p className={styles.scope}>{rangeLabel}（連結）</p>
          <p className={styles.scope}>{annual.note}</p>
          {annualAllMissing ? (
            <p className={styles.scope}>対象期間の年次実績は開示されていません。</p>
          ) : null}
          <details className={styles.ifrsNote}>
            <summary>年次の値と出典</summary>
            <ul>{annual.points.map(point => (
              <li key={point.periodId}>{point.label}　{point.value === null ? "—" : formatValue(point.value)}</li>
            ))}</ul>
            <p>{retrievedAtLabel(annual.retrievedAt, annual.sourceName)}</p>
            {annual.reports.map(([label, url]) => <a key={url} href={url}>{label} </a>)}
          </details>
        </>
      ) : series.annual && series.sources?.[0]?.docType === "決算説明資料" ? (
        <div className={styles.scope}>
          {series.note}
          {series.sources.map(source => <a key={source.url} href={source.url}>{source.label} </a>)}
        </div>
      ) : null}
      {isNonGaap && nonGaap ? (
        <details className={styles.ifrsNote}>
          <summary>算出方法・出典</summary>
          <p>{nonGaap.note}</p>
        </details>
      ) : null}
      <p id={`quarterly-chart-${series.key}-scroll-hint`} className={styles.scrollHint}>
        グラフは横にスクロールできます
      </p>
      <div
        id={hasTabs ? `${chartId}-panel` : undefined}
        role={hasTabs ? "tabpanel" : "region"}
        aria-label={
          hasTabs
            ? `${series.label}の${annual ? "年間推移" : isNonGaap && nonGaap ? `${nonGaap.label}営業利益四半期別推移` : isMovingAverage ? "4期移動平均" : "四半期別推移"}`
            : `${series.label}のグラフ`
        }
        aria-labelledby={hasTabs ? `${chartId}-${mode}` : undefined}
        className={styles.chartViewport}
        aria-describedby={`quarterly-chart-${series.key}-scroll-hint`}
        tabIndex={0}
      >
        <svg
          ref={setSvgElement}
          className={styles.chart}
          viewBox={annual ? `-24 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}` : `0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`}
          role="img"
          focusable="false"
        >
          <title>
            {annual ? `${series.label}の年間推移（${rangeLabel}）` : isNonGaap && nonGaap
              ? `${series.label}の${nonGaap.label}営業利益四半期別推移（${rangeLabel}）`
              : isMovingAverage
                ? `${series.label}の4期移動平均（${rangeLabel}）`
                : `${series.label}の${rangeLabel}四半期別推移`}
          </title>
          <desc>{description}</desc>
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
                y={16}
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
          {displayPoints.map((point, index) => {
            const pointIndex = isMovingAverage
              ? pointIndexByPeriod.get(point.periodId) ?? index
              : index;
            const groupIndex = yearGroups.findIndex(
              (group) => pointIndex >= group.startIndex && pointIndex < group.endIndex,
            );
            const yearGroup = yearGroups[groupIndex];
            const quarterIndex = pointIndex - yearGroup.startIndex;
            const x =
              PLOT_LEFT +
              slotWidth * pointIndex +
              GROUP_GAP * groupIndex +
              (slotWidth - BAR_WIDTH) / 2;
            const valueY = point.value === null ? zeroY : Math.max(PLOT_TOP, Math.min(PLOT_BOTTOM, yOf(point.value)));
            const top = Math.min(valueY, zeroY);
            const height = Math.abs(valueY - zeroY);
            const shortLabel = annual ? point.periodId.slice(-2) : `${yearGroup.label.slice(-2)}${QUARTER_LABELS[quarterIndex]}`;
            const barClassName =
              groupIndex === yearGroups.length - 1
                ? styles.barLatest
                : groupIndex === yearGroups.length - 2
                  ? styles.barMiddle
                  : styles.barOldest;
            return (
              <g key={point.periodId}>
                {point.value === null ? null : (
                  <rect
                    key={mode}
                    className={`${barClassName} ${animateMarks ? (point.value >= 0 ? motionStyles.barGrowPositive : motionStyles.barGrowNegative) : ""}`}
                    x={x}
                    y={top}
                    width={BAR_WIDTH}
                    height={height}
                    rx="3"
                  />
                )}
                <text
                  className={styles.yearTickLabel}
                  x={x + BAR_WIDTH / 2}
                  y={PLOT_BOTTOM + 18}
                  textAnchor="middle"
                >
                  {annual ? point.periodId : yearGroup.label}
                </text>
                <text
                  className={styles.quarterLabel}
                  x={x + BAR_WIDTH / 2}
                  y={PLOT_BOTTOM + 34}
                  textAnchor="middle"
                >
                  {annual ? "" : QUARTER_LABELS[quarterIndex]}
                </text>
                <text
                  className={styles.shortLabel}
                  x={x + BAR_WIDTH / 2}
                  y={PLOT_BOTTOM + 26}
                  textAnchor="middle"
                >
                  {shortLabel}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
      <div className={styles.visuallyHidden}>
        <table>
          <caption>
            {series.label}の{annual ? "年間推移" : isNonGaap && nonGaap ? `${nonGaap.label}営業利益四半期別業績` : isMovingAverage ? "4期移動平均" : "四半期別業績"}（{rangeLabel}）
          </caption>
          <thead>
            <tr>
              <th scope="col">{annual ? "決算期" : "四半期"}</th>
              <th scope="col">値</th>
            </tr>
          </thead>
          <tbody>
            {displayPoints.map((point) => (
              <tr key={point.periodId}>
                <th scope="row">{point.label}</th>
                <td>{point.value === null ? (isNonGaap ? "開示なし" : "—") : formatValue(point.value)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <td colSpan={2}>
                <span>単位: {series.unit}</span>
                {annual
                  ? `・${annual.note}`
                  : isNonGaap && nonGaap
                    ? `・${nonGaap.note}`
                    : isMovingAverage
                      ? "・直近4四半期の単独実績の平均"
                      : includeMethodology
                        ? `・${series.note}`
                        : null}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </figure>
  );
}
