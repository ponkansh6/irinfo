"use client";

import type { KeyboardEvent } from "react";
import styles from "./chart-view-tabs.module.css";

export type ChartViewMode =
  | "annual"
  | "quarterly"
  | "moving-average"
  | "financial-adjusted-moving-average"
  | "receivables-financial-adjusted-moving-average"
  | "non-gaap";

type ChartViewTabsProps = {
  id: string;
  label: string;
  selectedMode: ChartViewMode;
  onModeChange: (mode: ChartViewMode) => void;
  annual?: "only" | "additional";
  includeMovingAverage?: boolean;
  nonGaapLabel?: string;
  includeFinancialAdjusted?: boolean;
  financialAdjustedLabel?: string;
  includeReceivablesFinancialAdjusted?: boolean;
  receivablesFinancialAdjustedLabel?: string;
};

const DEFAULT_MODES: readonly { value: ChartViewMode; label: string }[] = [
  { value: "quarterly", label: "四半期" },
  { value: "moving-average", label: "4期MA" },
];

const NON_GAAP_MODE = {
  value: "non-gaap",
} as const;

const FINANCIAL_ADJUSTED_MODE = {
  value: "financial-adjusted-moving-average",
  label: "調整後4期MA",
} as const;

const RECEIVABLES_FINANCIAL_ADJUSTED_MODE = {
  value: "receivables-financial-adjusted-moving-average",
  label: "調整後4期MA",
} as const;

export function ChartViewTabs({
  id,
  label,
  selectedMode,
  onModeChange,
  annual,
  includeMovingAverage = true,
  nonGaapLabel,
  includeFinancialAdjusted = false,
  financialAdjustedLabel = "調整後4期MA",
  includeReceivablesFinancialAdjusted = false,
  receivablesFinancialAdjustedLabel = "調整後4期MA",
}: ChartViewTabsProps) {
  const modes = [
    ...(annual === "only" ? [] : DEFAULT_MODES.slice(0, includeMovingAverage ? 2 : 1)),
    ...(annual ? [{ value: "annual" as const, label: "長期" }] : []),
    ...(nonGaapLabel ? [{ ...NON_GAAP_MODE, label: nonGaapLabel }] : []),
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
