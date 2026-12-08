"use client";

import type { KeyboardEvent } from "react";
import styles from "./chart-view-tabs.module.css";

export type ChartViewMode = "quarterly" | "moving-average";

type ChartViewTabsProps = {
  id: string;
  label: string;
  selectedMode: ChartViewMode;
  onModeChange: (mode: ChartViewMode) => void;
};

const MODES: readonly { value: ChartViewMode; label: string }[] = [
  { value: "quarterly", label: "四半期" },
  { value: "moving-average", label: "4期移動平均" },
];

export function ChartViewTabs({ id, label, selectedMode, onModeChange }: ChartViewTabsProps) {
  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const currentIndex = MODES.findIndex(({ value }) => value === selectedMode);
    let nextIndex: number | undefined;

    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      nextIndex = (currentIndex + 1) % MODES.length;
    } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      nextIndex = (currentIndex - 1 + MODES.length) % MODES.length;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = MODES.length - 1;
    }

    if (nextIndex === undefined) {
      return;
    }

    event.preventDefault();
    const nextMode = MODES[nextIndex].value;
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
      {MODES.map(({ value, label }) => {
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
