"use client";

import { useEffect } from "react";

/** 初期表示のグラフは静止画のまま、画面外のグラフだけ初回進入時に動かす。 */
export function useChartVisibility(element: Element | null): void {
  useEffect(() => {
    if (!element) return;
    if (typeof IntersectionObserver === "undefined") {
      return;
    }

    let wasOutside = false;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) {
          wasOutside = true;
          return;
        }
        if (wasOutside) element.setAttribute("data-chart-visible", "true");
        observer.disconnect();
      },
      { rootMargin: "80px 0px" },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [element]);
}
