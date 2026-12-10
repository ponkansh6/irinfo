"use client";

import { useEffect } from "react";

/** Marks the chart as visible the first time it enters the viewport. */
export function useChartVisibility(element: Element | null): void {
  useEffect(() => {
    if (!element) return;
    if (typeof IntersectionObserver === "undefined") {
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        element.setAttribute("data-chart-visible", "true");
        observer.disconnect();
      },
      { threshold: 0.05, rootMargin: "0px 0px -20% 0px" },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [element]);
}
