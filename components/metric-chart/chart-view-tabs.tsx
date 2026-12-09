"use client";

import type { KeyboardEvent } from "react";
import styles from "./chart-view-tabs.module.css";

export type ChartViewMode =
  | "quarterly"
  | "moving-average"
  | "financial-adjusted-moving-average"
  | "receivables-financial-adjusted-moving-average";

type ChartViewTabsProps = {
  id: string;
  label: string;
  selectedMode: ChartViewMode;
  onModeChange: (mode: ChartViewMode) => void;
  includeMovingAverage?: boolean;
  includeFinancialAdjusted?: boolean;
  financialAdjustedLabel?: string;
  includeReceivablesFinancialAdjusted?: boolean;
  receivablesFinancialAdjustedLabel?: string;
};

const DEFAULT_MODES: readonly { value: ChartViewMode; label: string }[] = [
  { value: "quarterly", label: "四半期" },
  { value: "moving-average", label: "4期移動平均" },
];

const FINANCIAL_ADJUSTED_MODE = {
  value: "financial-adjusted-moving-average",
  label: "金融調整4期平均",
} as const;

const RECEIVABLES_FINANCIAL_ADJUSTED_MODE = {
  value: "receivables-financial-adjusted-moving-average",
  label: "債権・金融調整4期平均",
} as const;

export function ChartViewTabs({
  id,
  label,
  selectedMode,
  onModeChange,
  includeMovingAverage = true,
  includeFinancialAdjusted = false,
  financialAdjustedLabel = "金融調整4期平均",
  includeReceivablesFinancialAdjusted = false,
  receivablesFinancialAdjustedLabel = "債権・金融調整4期平均",
}: ChartViewTabsProps) {
  const modes = [
    DEFAULT_MODES[0],
    ...(includeMovingAverage ? [DEFAULT_MODES[1]] : []),
    ...(includeFinancialAdjusted
      ? [{ ...FINANCIAL_ADJUSTED_MODE, label: financialAdjustedLabel }]
      : []),
    ...(includeReceivablesFinancialAdjusted
      ? [{ ...RECEIVABLES_FINANCIAL_ADJUSTED_MODE, label: receivablesFinancialAdjustedLabel }]
      : []),
  ];

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const currentIndex = modes.findIndex(({ value }) => value === selectedMode);
    let nextIndex: number | undefined;

    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      nextIndex = (currentIndex + 1) % modes.length;
    } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      nextIndex = (currentIndex - 1 + modes.length) % modes.length;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = modes.length - 1;
    }

    if (nextIndex === undefined) {
      return;
    }

    event.preventDefault();
    const nextMode = modes[nextIndex].value;
    onModeChange(nextMode);
    document.getElementById(`${id}-${nextMode}`)?.focus();
  }

  return (
    <div
      className={styles.tabs}
      role="tablist"
      aria-label={`${label}の表示方法`}
      onKeyDown={handleKeyDown}
    >
      {modes.map(({ value, label }) => {
        const isSelected = selectedMode === value;
        return (
          <button
            key={value}
            id={`${id}-${value}`}
            className={styles.tab}
            type="button"
            role="tab"
            aria-selected={isSelected}
            aria-controls={`${id}-panel`}
            tabIndex={isSelected ? 0 : -1}
            onClick={() => onModeChange(value)}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}
