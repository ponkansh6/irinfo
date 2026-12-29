"use client";

import type { KeyboardEvent } from "react";
import styles from "./chart-view-tabs.module.css";

export type ChartViewMode =
  | "quarterly"
  | "moving-average"
  | "company-fcf"
  | "non-gaap";

type ChartViewTabsProps = {
  id: string;
  label: string;
  selectedMode: ChartViewMode;
  onModeChange: (mode: ChartViewMode) => void;
  includeMovingAverage?: boolean;
  nonGaapLabel?: string;
  includeCompanyFcf?: boolean;
};

const DEFAULT_MODES: readonly { value: ChartViewMode; label: string }[] = [
  { value: "quarterly", label: "四半期" },
  { value: "moving-average", label: "4期MA" },
];

export function ChartViewTabs({
  id,
  label,
  selectedMode,
  onModeChange,
  includeMovingAverage = true,
  nonGaapLabel,
  includeCompanyFcf = false,
}: ChartViewTabsProps) {
  const modes = [
    ...DEFAULT_MODES.slice(0, includeMovingAverage ? 2 : 1),
    ...(nonGaapLabel ? [{ value: "non-gaap" as const, label: nonGaapLabel }] : []),
    ...(includeCompanyFcf ? [{ value: "company-fcf" as const, label: "会社開示FCF" }] : []),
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
