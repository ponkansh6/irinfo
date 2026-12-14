"use client";

import { useEffect, useRef, useState } from "react";
import type {
  FcfFinancialAdjustmentScope,
  FcfMovingAveragePoint,
  FcfSeries,
} from "@/lib/data/quarterly";
import { formatAmount } from "@/lib/format/number";
import { ChartViewTabs, type ChartViewMode } from "./chart-view-tabs";
import {
  formatCompactTick,
  formatTick,
  getQuarterlyAxisScale,
} from "./quarterly-axis";
import styles from "./fcf-chart.module.css";
import motionStyles from "./chart-motion.module.css";
import { useChartVisibility } from "./use-chart-visibility";
import { useAxisTransition } from "./use-axis-transition";

type FcfChartProps = {
  series: FcfSeries<string>;
  movingAveragePoints?: readonly FcfMovingAveragePoint<string>[];
  financialAdjustedMovingAveragePoints?: readonly FcfMovingAveragePoint<string>[];
  receivablesFinancialAdjustedMovingAveragePoints?: readonly FcfMovingAveragePoint<string>[];
  financialAdjustmentScope?: FcfFinancialAdjustmentScope;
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

function formatMobileTick(value: number): string {
  if (Math.abs(value) < 100_000) {
    return formatCompactTick(value);
  }
  const formattedValue = new Intl.NumberFormat("ja-JP", {
    maximumFractionDigits: 3,
  }).format(value / 1_000_000);
  return `${formattedValue}兆`;
}

export function FcfChart({
  series,
  movingAveragePoints,
  financialAdjustedMovingAveragePoints,
  receivablesFinancialAdjustedMovingAveragePoints,
  financialAdjustmentScope = "financial-items",
}: FcfChartProps) {
  const [svgElement, setSvgElement] = useState<SVGSVGElement | null>(null);
  useChartVisibility(svgElement);
  const viewportRef = useRef<HTMLDivElement>(null);
  const [isScrollable, setIsScrollable] = useState(false);
  const [isMobileViewport, setIsMobileViewport] = useState(false);
  const [mode, setMode] = useState<ChartViewMode>("quarterly");
  const averagePoints = movingAveragePoints?.length ? movingAveragePoints : undefined;
  const adjustedAveragePoints = financialAdjustedMovingAveragePoints?.length
    ? financialAdjustedMovingAveragePoints
    : undefined;
  const receivablesAdjustedAveragePoints = receivablesFinancialAdjustedMovingAveragePoints?.length
    ? receivablesFinancialAdjustedMovingAveragePoints
    : undefined;
  const hasMovingAverage = averagePoints !== undefined;
  const hasAdjustedMovingAverage = adjustedAveragePoints !== undefined;
  const hasReceivablesAdjustedMovingAverage = receivablesAdjustedAveragePoints !== undefined;
  const hasAnyAdjustedMovingAverage =
    hasAdjustedMovingAverage || hasReceivablesAdjustedMovingAverage;
  const hasAnyMovingAverage = hasMovingAverage || hasAnyAdjustedMovingAverage;
  const hasUnselectedAdjustedMode =
    (mode === "financial-adjusted-moving-average" && !hasAdjustedMovingAverage) ||
    (mode === "receivables-financial-adjusted-moving-average" &&
      !hasReceivablesAdjustedMovingAverage);
  const effectiveMode =
    (mode === "moving-average" && !hasMovingAverage) ||
    hasUnselectedAdjustedMode
      ? "quarterly"
      : mode;
  const isFinancialAdjustedMovingAverage =
    effectiveMode === "financial-adjusted-moving-average";
  const isReceivablesFinancialAdjustedMovingAverage =
    effectiveMode === "receivables-financial-adjusted-moving-average";
  const isAnyAdjustmentMode =
    isFinancialAdjustedMovingAverage || isReceivablesFinancialAdjustedMovingAverage;
  const isBankAdjustedMovingAverage =
    isFinancialAdjustedMovingAverage &&
    financialAdjustmentScope === "receivables-bank-items";
  const isMovingAverage =
    effectiveMode === "moving-average" || isAnyAdjustmentMode;
  const modeLabel = isBankAdjustedMovingAverage
    ? "債権・銀行項目調整後4期移動平均"
    : isReceivablesFinancialAdjustedMovingAverage
      ? "債権・金融項目調整後4期移動平均"
      : isFinancialAdjustedMovingAverage
        ? "金融項目調整後4期移動平均"
        : isMovingAverage
          ? "4期移動平均"
          : "四半期別推移";
  const averageDataPoints = isReceivablesFinancialAdjustedMovingAverage
    ? receivablesAdjustedAveragePoints ?? []
    : isFinancialAdjustedMovingAverage
      ? adjustedAveragePoints ?? []
      : averagePoints ?? [];
  const chartId = `fcf-chart-${series.key}`;
  const allValues = isMovingAverage
    ? averageDataPoints.flatMap((point) => [
        point.freeCashFlow,
        point.operatingCashFlow,
        point.capitalExpenditures === null ? null : -point.capitalExpenditures,
      ].filter((value): value is number => value !== null))
    : series.points.flatMap((point) => [
        point.value,
        point.operatingCashFlow,
        -point.capitalExpenditures,
      ]);
  const targetAxis = getQuarterlyAxisScale(allValues.length ? allValues : [0]);
  const { axis, animateMarks } = useAxisTransition(targetAxis, effectiveMode);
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
  const rangeLabel = series.chart?.rangeLabel ?? "2024年度Q1〜2026年度Q2";
  const slotWidth =
    (PLOT_RIGHT - PLOT_LEFT - GROUP_GAP * (yearGroups.length - 1)) / series.points.length;
  const yearGroupCenters = yearGroups.map((group, groupIndex) => {
    const count = group.endIndex - group.startIndex;
    return (
      PLOT_LEFT +
      slotWidth * (group.startIndex + (count - 1) / 2) +
      GROUP_GAP * groupIndex
    );
  });
  const pointIndexByPeriod = new Map(
    series.points.map((point, index) => [point.periodId, index]),
  );
  const xAt = (index: number) => {
    const groupIndex = yearGroups.findIndex(
      (group) => index >= group.startIndex && index < group.endIndex,
    );
    return PLOT_LEFT + slotWidth * index + GROUP_GAP * groupIndex + slotWidth / 2;
  };

  const description = isMovingAverage
    ? isBankAdjustedMovingAverage
      ? `直近4四半期の平均。営業債権及びその他の債権と、非流動の携帯端末等割賦債権、銀行連結後の貸出金・預金・借入金の増減額を符号付きで連結営業CFから控除しています。調整後営業CF、連結設備投資額、債権・銀行項目調整後FCFを線で表示。通常の請求・回収による債権の変動も調整対象です。設備投資額は支出額の符号を反転して負向きに表示しています。単位は${series.unit}。`
      : isReceivablesFinancialAdjustedMovingAverage
        ? `直近4四半期の単独実績の平均。連結営業CFから営業債権と銀行・カード・証券のCF6項目を控除した調整後営業CFとFCF、連結設備投資額を線で表示。通常の請求・回収による債権の変動も調整対象です。単位は${series.unit}。`
        : isFinancialAdjustedMovingAverage
          ? `直近4四半期の単独実績の平均。連結営業CFから銀行・カード・証券のCF6項目を控除した調整後営業CFと調整後FCF、連結設備投資額を線で表示。設備投資額は支出額の符号を反転して負向きに表示しています。単位は${series.unit}。`
          : `直近4四半期の単独実績の平均。FCF、営業CF、設備投資額を線で表示。設備投資額は支出額の符号を反転して負向きに表示しています。単位は${series.unit}。`
    : `営業CFと設備投資額を棒で、FCFを線と点で表示。設備投資額は元の正負を保ち、図では算出に使う額の符号を反転しています。単位は${series.unit}。${series.note}は累計値の差し引きで算出しています。各期の元の値は続く表で確認できます。`;

  const lineSegments = (valuesByPeriod: ReadonlyMap<string, number | null>) => {
    const segments: string[][] = [];
    let currentSegment: string[] = [];
    series.points.forEach((point, index) => {
      const x = xAt(index);
      const value = valuesByPeriod.get(point.periodId) ?? null;
      if (value === null) {
        if (currentSegment.length) segments.push(currentSegment);
        currentSegment = [];
        return;
      }
      currentSegment.push(`${x},${yOf(value)}`);
    });
    if (currentSegment.length) segments.push(currentSegment);
    return segments;
  };

  const averageFcfByPeriod = new Map(
    averageDataPoints.map(({ periodId, freeCashFlow }) => [periodId, freeCashFlow]),
  );
  const averageOperatingCashFlowByPeriod = new Map(
    averageDataPoints.map(({ periodId, operatingCashFlow }) => [periodId, operatingCashFlow]),
  );
  const averageCapitalExpendituresByPeriod = new Map(
    averageDataPoints.map(({ periodId, capitalExpenditures }) => [
      periodId,
      capitalExpenditures === null ? null : -capitalExpenditures,
    ]),
  );
  const quarterlyFcfByPeriod = new Map(
    series.points.map(({ periodId, value }) => [periodId, value]),
  );
  const fcfSegments = lineSegments(
    isMovingAverage ? averageFcfByPeriod : quarterlyFcfByPeriod,
  );
  const operatingCashFlowSegments = isMovingAverage
    ? lineSegments(averageOperatingCashFlowByPeriod)
    : [];
  const capitalExpenditureSegments = isMovingAverage
    ? lineSegments(averageCapitalExpendituresByPeriod)
    : [];

  useEffect(() => {
    if (mode !== effectiveMode) {
      setMode(effectiveMode);
    }
  }, [effectiveMode, mode]);

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) {
      return;
    }

    const updateScrollability = () => {
      const isWideViewport =
        window.matchMedia?.("(min-width: 481px)").matches ??
        window.innerWidth >= 481;
      setIsMobileViewport(!isWideViewport);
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
    <figure id="free-cash-flow-chart" className={styles.figure}>
      <h3 className={styles.title}>
        {isBankAdjustedMovingAverage
          ? "債権・銀行項目調整後FCF"
          : isReceivablesFinancialAdjustedMovingAverage
            ? "債権・金融項目調整後FCF"
            : isFinancialAdjustedMovingAverage
              ? "金融項目調整後FCF"
              : series.label}
      </h3>
      {hasAnyMovingAverage ? (
        <ChartViewTabs
          id={chartId}
          label={series.label}
          selectedMode={effectiveMode}
          onModeChange={(nextMode) => {
            setMode(nextMode);
          }}
          includeMovingAverage={hasMovingAverage}
          includeFinancialAdjusted={hasAdjustedMovingAverage}
          includeReceivablesFinancialAdjusted={hasReceivablesAdjustedMovingAverage}
          financialAdjustedLabel="調整後4期MA"
          receivablesFinancialAdjustedLabel="調整後4期MA"
        />
      ) : null}
      <div
        ref={viewportRef}
        id={hasAnyMovingAverage ? `${chartId}-panel` : undefined}
        className={styles.chartViewport}
        role={hasAnyMovingAverage ? "tabpanel" : isScrollable ? "region" : undefined}
        aria-label={
          hasAnyMovingAverage
            ? `${series.label}の${modeLabel}`
            : isScrollable
              ? `${series.label}のグラフ`
              : undefined
        }
        aria-labelledby={hasAnyMovingAverage ? `${chartId}-${effectiveMode}` : undefined}
        aria-describedby={isScrollable ? `fcf-chart-${series.key}-scroll-hint` : undefined}
        tabIndex={hasAnyMovingAverage || isScrollable ? 0 : undefined}
      >
        <p id={`fcf-chart-${series.key}-scroll-hint`} className={styles.scrollHint}>
          グラフは横にスクロールできます
        </p>
        <svg
          ref={setSvgElement}
          className={styles.chart}
          viewBox={isMobileViewport ? `-55 0 ${VIEW_WIDTH + 55} ${VIEW_HEIGHT}` : `0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`}
          role="img"
          focusable="false"
        >
          <defs>
            <clipPath id={`${chartId}-plot-clip`}>
              <path d={`M ${PLOT_LEFT - 6} ${PLOT_TOP - 6} H ${PLOT_RIGHT + 6} V ${PLOT_BOTTOM + 6} H ${PLOT_LEFT - 6} Z`} />
            </clipPath>
          </defs>
          <title>
            {isMovingAverage
              ? `${series.label}の${modeLabel}（${rangeLabel}）`
              : `${series.label}の${rangeLabel}四半期別推移`}
          </title>
          <desc>{description}</desc>

          {/* 凡例 */}
          <g
            transform={`translate(${PLOT_LEFT}, 18)`}
            className={`${styles.legend} ${isAnyAdjustmentMode ? styles.adjustedLegend : ""}`}
          >
            {isMovingAverage ? (
              <>
                <g transform="translate(0, 0)">
                  <line x1="0" y1="5" x2="12" y2="5" className={styles.legendLine} />
                  <circle cx="6" cy="5" r="3" className={styles.legendMarker} />
                  <text x="18" y="9" className={styles.legendText}>
                    {isAnyAdjustmentMode ? "調整後FCF" : "FCF"}
                  </text>
                </g>
                <g className={styles.legendOperatingCashFlow} transform="translate(90, 0)">
                  <line x1="0" y1="5" x2="12" y2="5" className={styles.legendOperatingCashFlowLine} />
                  <circle cx="6" cy="5" r="3" className={styles.legendOperatingCashFlowMarker} />
                  <text x="18" y="9" className={styles.legendText}>
                    {isAnyAdjustmentMode ? "調整後営業CF" : "営業CF"}
                  </text>
                </g>
                <g className={styles.legendCapEx} transform="translate(220, 0)">
                  <line x1="0" y1="5" x2="12" y2="5" className={styles.legendCapExLine} />
                  <circle cx="6" cy="5" r="3" className={styles.legendCapExMarker} />
                  <text x="18" y="9" className={styles.legendText}>設備投資</text>
                </g>
              </>
            ) : (
              <>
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
              </>
            )}
          </g>

          <text className={styles.unitLabel} x={PLOT_LEFT} y={VIEW_HEIGHT - 2}>
            （{series.unit}）
          </text>
          {yearGroups.map((group, groupIndex) => {
            const suffix = group.suffix ?? "年度";
            return (
              <text
                key={group.label}
                className={styles.groupLabel}
                x={yearGroupCenters[groupIndex]}
                y={52}
                textAnchor="middle"
              >
                {group.label}{suffix}
              </text>
            );
          })}
          {isMobileViewport
            ? yearGroups.map((group, groupIndex) => {
                return (
                  <text
                    key={`${group.label}-mobile`}
                    className={styles.groupLabelCompact}
                    x={yearGroupCenters[groupIndex]}
                    y={52}
                    textAnchor="middle"
                  >
                    {group.label.slice(0, 4)}
                  </text>
                );
              })
            : null}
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
                  {isMobileViewport ? formatMobileTick(tick) : formatCompactTick(tick)}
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
          <g
            key={effectiveMode}
            clipPath={animateMarks ? undefined : `url(#${chartId}-plot-clip)`}
          >
          {!isMovingAverage ? series.points.map((point, index) => {
            const groupIndex = yearGroups.findIndex(
              (group) => index >= group.startIndex && index < group.endIndex,
            );
            const yearGroup = yearGroups[groupIndex];
            const quarterIndex = index - yearGroup.startIndex;
            const slotX = xAt(index) - slotWidth / 2;

            const totalGroupWidth = BAR_WIDTH * 2 + BAR_GAP;
            const opX = slotX + (slotWidth - totalGroupWidth) / 2;
            const invX = opX + BAR_WIDTH + BAR_GAP;

            const opY = yOf(point.operatingCashFlow);
            const opTop = Math.min(opY, zeroY);
            const opHeight = Math.abs(opY - zeroY);

            const capExY = yOf(-point.capitalExpenditures);
            const capExTop = Math.min(capExY, zeroY);
            const capExHeight = Math.abs(capExY - zeroY);

            return (
              <g key={point.periodId}>
                <rect
                  className={`${point.operatingCashFlow >= 0 ? styles.barOpPositive : styles.barOpNegative} ${styles.barOperating} ${animateMarks ? point.operatingCashFlow >= 0 ? motionStyles.barGrowPositive : motionStyles.barGrowNegative : ""}`}
                  x={opX}
                  y={opTop}
                  width={BAR_WIDTH}
                  height={opHeight}
                  rx="2"
                />
                <rect
                  className={`${styles.barInvesting} ${animateMarks ? capExY >= zeroY ? motionStyles.barGrowNegative : motionStyles.barGrowPositive : ""}`}
                  x={invX}
                  y={capExTop}
                  width={BAR_WIDTH}
                  height={capExHeight}
                  rx="2"
                />
              </g>
            );
          }) : null}
          {fcfSegments.map((segment, index) => (
            <polyline
              key={`fcf-line-${index}`}
              className={`${styles.line} ${animateMarks ? motionStyles.lineDraw : ""}`}
              points={segment.join(" ")}
            />
          ))}
          {isMovingAverage ? operatingCashFlowSegments.map((segment, index) => (
            <polyline
              key={`operating-cash-flow-line-${index}`}
              className={`${styles.operatingCashFlowLine} ${animateMarks ? motionStyles.lineDraw : ""}`}
              points={segment.join(" ")}
            />
          )) : null}
          {isMovingAverage ? capitalExpenditureSegments.map((segment, index) => (
            <polyline
              key={`capital-expenditure-line-${index}`}
              className={`${styles.capExLine} ${animateMarks ? motionStyles.lineDraw : ""}`}
              points={segment.join(" ")}
            />
          )) : null}
          {!isMovingAverage ? series.points.map((point, index) => {
            const x = xAt(index);
            const y = yOf(point.value);
            return (
              <circle
                key={`marker-${point.periodId}`}
                className={`${styles.marker} ${animateMarks ? motionStyles.pointEnter : ""}`}
                cx={x}
                cy={y}
                r={4}
              />
            );
          }) : null}
          {isMovingAverage ? averageDataPoints.map((point) => {
            const pointIndex = pointIndexByPeriod.get(point.periodId);
            if (pointIndex === undefined) return null;
            const x = xAt(pointIndex);
            const markerValues = [
              { key: "fcf", value: point.freeCashFlow, className: styles.marker },
              { key: "cash-flow", value: point.operatingCashFlow, className: styles.operatingCashFlowMarker },
              {
                key: "capex",
                value: point.capitalExpenditures === null ? null : -point.capitalExpenditures,
                className: styles.capExMarker,
              },
            ];
            return (
              <g key={`average-markers-${point.periodId}`}>
                {markerValues.map(({ key, value, className }) => value === null ? null : (
                  <circle
                    key={key}
                    className={`${className} ${animateMarks ? motionStyles.pointEnter : ""}`}
                    cx={x}
                    cy={yOf(value)}
                    r={4}
                  />
                ))}
              </g>
            );
          }) : null}
          </g>
          {series.points.map((point, index) => {
            const groupIndex = yearGroups.findIndex(
              (group) => index >= group.startIndex && index < group.endIndex,
            );
            const yearGroup = yearGroups[groupIndex];
            const quarterIndex = index - yearGroup.startIndex;
            const shortLabel = QUARTER_LABELS[quarterIndex];
            const x = xAt(index);
            return (
              <g key={`period-label-${point.periodId}`}>
                <text
                  className={styles.yearTickLabel}
                  x={x}
                  y={PLOT_BOTTOM + 18}
                  textAnchor="middle"
                >
                  {yearGroup.label}
                </text>
                <text
                  className={styles.quarterLabel}
                  x={x}
                  y={PLOT_BOTTOM + 34}
                  textAnchor="middle"
                >
                  {QUARTER_LABELS[quarterIndex]}
                </text>
                <text
                  className={styles.shortLabel}
                  x={x}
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
      <figcaption className={styles.caption}>
        {isBankAdjustedMovingAverage
          ? "連結営業CFから営業債権及びその他の債権、非流動の携帯端末等割賦債権、銀行連結後の貸出金・預金・借入金の増減を符号付きで控除。通常の請求・回収による債権変動も含みます。FCF＝調整後営業CF－連結設備投資額。"
          : isReceivablesFinancialAdjustedMovingAverage
            ? "連結営業CFから営業債権と銀行・カード・証券のCF6項目を符号付きで控除。通常の請求・回収による債権変動も含みます。FCF＝調整後営業CF－連結設備投資額。"
            : isFinancialAdjustedMovingAverage
              ? "連結営業CFから銀行・カード・証券のCF6項目を控除。設備投資は連結値で、支出額の符号を反転して表示。"
              : isMovingAverage
                ? "設備投資は符号を反転して表示。"
                : "FCF＝営業CF－設備投資額。設備投資は符号を反転して表示。"}
      </figcaption>
      <div className={styles.visuallyHidden}>
        <table>
          <caption>
            {series.label}の{modeLabel}（{rangeLabel}、単位: {series.unit}）。
            {isBankAdjustedMovingAverage
              ? "直近4四半期の平均。営業債権及びその他の債権と、非流動の携帯端末等割賦債権、銀行連結後の貸出金・預金・借入金の増減額を符号付きで連結営業CFから控除。通常の請求・回収による債権の変動も含む。設備投資額は連結ベースの支出額。"
              : isReceivablesFinancialAdjustedMovingAverage
                ? "直近4四半期の単独実績を平均。営業債権と銀行・カード・証券のCF6項目を符号付きで連結営業CFから控除。通常の請求・回収による債権の変動も含む。設備投資額は連結ベースの支出額。"
                : isFinancialAdjustedMovingAverage
                  ? "直近4四半期の単独実績を平均。連結営業CFから銀行・カード・証券のCF6項目を控除。設備投資額は連結ベースの支出額。"
                  : isMovingAverage
                    ? "直近4四半期の単独実績を平均。設備投資額は支出額の平均値。"
                    : `${series.note}（累計値の差し引きで算出）`}
          </caption>
          <thead>
            <tr>
              <th scope="col">四半期</th>
              <th scope="col">
                {isBankAdjustedMovingAverage
                  ? "債権等調整後営業CF"
                  : isAnyAdjustmentMode
                    ? "調整後営業CF"
                    : "営業CF"}
              </th>
              <th scope="col">
                {isAnyAdjustmentMode ? "連結設備投資額" : "設備投資額"}
              </th>
              <th scope="col">
                {isBankAdjustedMovingAverage
                  ? "債権・銀行項目調整後FCF"
                  : isReceivablesFinancialAdjustedMovingAverage
                    ? "債権・金融項目調整後FCF"
                    : isFinancialAdjustedMovingAverage
                      ? "調整後FCF"
                      : "FCF"}
              </th>
            </tr>
          </thead>
          <tbody>
            {!isMovingAverage ? series.points.map((point) => (
              <tr key={point.periodId}>
                <th scope="row">{point.label}</th>
                <td>{formatValue(point.operatingCashFlow)}</td>
                <td>{formatValue(point.capitalExpenditures)}</td>
                <td>{formatValue(point.value)}</td>
              </tr>
            )) : averageDataPoints.map((point) => (
              <tr key={point.periodId}>
                <th scope="row">{point.label}</th>
                <td>{point.operatingCashFlow === null ? "—" : formatValue(point.operatingCashFlow)}</td>
                <td>{point.capitalExpenditures === null ? "—" : formatValue(point.capitalExpenditures)}</td>
                <td>{point.freeCashFlow === null ? "—" : formatValue(point.freeCashFlow)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  );
}
