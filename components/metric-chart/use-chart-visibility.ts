"use client";

import { useEffect, useState } from "react";

/** Returns true once the chart has entered the viewport. */
export function useChartVisibility(element: Element | null): boolean {
  const [hasEnteredViewport, setHasEnteredViewport] = useState(false);

  useEffect(() => {
    if (!element || hasEnteredViewport) return;
    if (typeof IntersectionObserver === "undefined") {
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        setHasEnteredViewport(true);
        observer.disconnect();
      },
      { threshold: 0.05, rootMargin: "0px 0px -20% 0px" },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [element, hasEnteredViewport]);

  return hasEnteredViewport;
}
