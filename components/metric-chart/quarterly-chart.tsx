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
  movingAverageScopeNote?: string;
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

export function QuarterlyChart({
  series,
  movingAveragePoints,
  movingAverageScopeNote,
  includeMethodology = true,
  nonGaap,
}: QuarterlyChartProps) {
  const [mode, setMode] = useState<ChartViewMode>("quarterly");
  const hasTabs = Boolean(movingAveragePoints?.length || nonGaap);
  const [svgElement, setSvgElement] = useState<SVGSVGElement | null>(null);
  useChartVisibility(svgElement);
  const availableMovingAveragePoints = movingAveragePoints?.length
    ? movingAveragePoints
    : undefined;
  const isMovingAverage = mode === "moving-average" && availableMovingAveragePoints !== undefined;
  const nonGaapPoints = mode === "non-gaap" ? nonGaap?.points : undefined;
  const isNonGaap = nonGaapPoints !== undefined;
  const displayPoints = nonGaapPoints ?? (isMovingAverage ? availableMovingAveragePoints : series.points);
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

  const yearGroups = series.chart?.yearGroups ?? [
    { label: "2024", suffix: "年度", startIndex: 0, endIndex: 4 },
    { label: "2025", suffix: "年度", startIndex: 4, endIndex: 8 },
    { label: "2026", suffix: "年度", startIndex: 8, endIndex: series.points.length },
  ];
  const latestNote = series.latestNote ?? series.chart?.latestNote ?? "2026年度はQ2まで公表済み";
  const rangeLabel = series.chart?.rangeLabel ?? "2024年度Q1〜2026年度Q2";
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
        `${point.label}${isMovingAverage && "scopeLabel" in point && point.scopeLabel ? `（${point.scopeLabel}）` : ""}: ${point.value === null ? (isNonGaap ? "開示なし" : "データなし") : formatValue(point.value)}`,
    ),
    ...(isMovingAverage && movingAverageScopeNote ? [movingAverageScopeNote] : []),
    `単位: ${series.unit}`,
    isNonGaap && nonGaap
      ? `算出方法: ${nonGaap.note}`
      : isMovingAverage
        ? "算出方法: 直近4四半期の単独実績の平均値"
        : includeMethodology
          ? `算出方法: ${series.note}`
          : null,
    includeMethodology ? latestNote : null,
  ].filter((item): item is string => item !== null).join("。");

  return (
    <figure id={`${series.key}-chart`} className={styles.figure}>
      <div className={styles.heading}>
        <h3 className={styles.title}>{series.label}</h3>
        {hasTabs ? (
          <ChartViewTabs
            id={chartId}
            label={series.label}
            includeMovingAverage={Boolean(availableMovingAveragePoints)}
            selectedMode={mode}
            onModeChange={setMode}
            nonGaapLabel={nonGaap?.label}
          />
        ) : null}
      </div>
      {series.segmentOverview ? (
        <details className={styles.ifrsNote}>
          <summary>事業内容・主な構成企業</summary>
          <p>事業内容　{series.segmentOverview.business}</p>
          {series.segmentOverview.members.kind === "unconfirmed" ? (
            <p>{series.segmentOverview.members.note}</p>
          ) : (
            <p>
              {series.segmentOverview.members.kind === "divisions" ? "主な事業部門" : "主な構成企業"}　
              {series.segmentOverview.members.items
                .map((item) => (item.role ? `${item.name}（${item.role}）` : item.name))
                .join("、")}
            </p>
          )}
          {series.segmentOverview.scopeNote ? <p>{series.segmentOverview.scopeNote}</p> : null}
          <p>{series.segmentOverview.periodLabel}時点</p>
          {series.segmentOverview.sources.map((source) => (
            <a key={source.url} href={source.url} target="_blank" rel="noopener noreferrer">
              {source.label}
            </a>
          ))}
        </details>
      ) : null}
      {series.key === "ebitda" && (
        <details className={styles.ifrsNote}>
          <summary>EBITDAの定義</summary>
          <p>{series.note}</p>
        </details>
      )}
      {series.key.endsWith("-personnel") && series.sources?.[0]?.docType === "決算説明資料" ? (
        <details className={styles.ifrsNote}>
          <summary>人件費の範囲と出典</summary>
          <p>{series.note}</p>
          {series.sources.map((source) => (
            <a key={source.url} href={source.url}>{source.label}</a>
          ))}
        </details>
      ) : null}
      {isNonGaap && nonGaap ? (
        <details className={styles.ifrsNote}>
          <summary>算出方法・出典</summary>
          <p>{nonGaap.note}</p>
          {nonGaap.sources.map((source) => (
            <a key={source.url} href={source.url}>{source.label}</a>
          ))}
        </details>
      ) : null}
      {isMovingAverage && movingAverageScopeNote ? (
        <p className={styles.scopeNote}>{movingAverageScopeNote}</p>
      ) : null}
      <p id={`quarterly-chart-${series.key}-scroll-hint`} className={styles.scrollHint}>
        グラフは横にスクロールできます
      </p>
      <div
        id={hasTabs ? `${chartId}-panel` : undefined}
        role={hasTabs ? "tabpanel" : "region"}
        aria-label={
          hasTabs
            ? `${series.label}の${isNonGaap && nonGaap ? `${nonGaap.label}営業利益四半期別推移` : isMovingAverage ? "4期移動平均" : "四半期別推移"}`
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
          viewBox={`0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`}
          role="img"
          focusable="false"
        >
          <title>
            {isNonGaap && nonGaap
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
          {isMovingAverage ? displayPoints.flatMap((point, index) => {
            const next = displayPoints[index + 1];
            const scope = ("scopeLabel" in point ? point.scopeLabel : undefined) as string | undefined;
            const nextScope = (next && "scopeLabel" in next ? next.scopeLabel : undefined) as string | undefined;
            if (!scope || !nextScope || scope === nextScope) return [];
            const pointIndex = pointIndexByPeriod.get(point.periodId) ?? index;
            const groupIndex = yearGroups.findIndex(
              (group) => pointIndex >= group.startIndex && pointIndex < group.endIndex,
            );
            const x = PLOT_LEFT + slotWidth * (pointIndex + 1) + GROUP_GAP * groupIndex;
            return [(
              <g key={`scope-${point.periodId}`} data-scope-separator="true">
                <line className={styles.scopeSeparator} x1={x} x2={x} y1={PLOT_TOP - 8} y2={PLOT_BOTTOM + 4} />
                <text className={styles.scopeLabel} x={x - 4} y={PLOT_TOP - 14} textAnchor="end">{scope}</text>
                <text className={styles.scopeLabel} x={x + 4} y={PLOT_TOP - 14} textAnchor="start">{nextScope}</text>
              </g>
            )];
          }) : null}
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
            const shortLabel = `${yearGroup.label.slice(-2)}${QUARTER_LABELS[quarterIndex]}`;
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
                  {yearGroup.label}
                </text>
                <text
                  className={styles.quarterLabel}
                  x={x + BAR_WIDTH / 2}
                  y={PLOT_BOTTOM + 34}
                  textAnchor="middle"
                >
                  {QUARTER_LABELS[quarterIndex]}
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
            {series.label}の{isNonGaap && nonGaap ? `${nonGaap.label}営業利益四半期別業績` : isMovingAverage ? "4期移動平均" : "四半期別業績"}（{rangeLabel}）
          </caption>
          <thead>
            <tr>
              <th scope="col">四半期</th>
              <th scope="col">値</th>
            </tr>
          </thead>
          <tbody>
            {displayPoints.map((point) => (
              <tr key={point.periodId}>
                <th scope="row">{point.label}{isMovingAverage && "scopeLabel" in point && point.scopeLabel ? `（${point.scopeLabel}）` : ""}</th>
                <td>{point.value === null ? (isNonGaap ? "開示なし" : "—") : formatValue(point.value)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <td colSpan={2}>
                <span>単位: {series.unit}</span>
                {isNonGaap && nonGaap
                  ? `・${nonGaap.note}`
                  : isMovingAverage
                    ? `・直近4四半期の単独実績の平均${movingAverageScopeNote ? `・${movingAverageScopeNote}` : ""}`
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
