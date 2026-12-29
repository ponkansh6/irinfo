"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { getQuarterlyAxisScale, type AxisScale } from "./quarterly-axis";

const HOLD_MS = 150;
const TRANSITION_MS = 300;

function sameScale(a: AxisScale, b: AxisScale) {
  return a.lowerBound === b.lowerBound && a.upperBound === b.upperBound;
}

export function useAxisTransition(target: AxisScale, changeKey: string, onlyOnKeyChange = false) {
  const [axis, setAxis] = useState(target);
  const [animateMarks, setAnimateMarks] = useState(true);
  const liveAxis = useRef(target);
  const previousKey = useRef(changeKey);
  const frame = useRef<number | null>(null);

  useLayoutEffect(() => {
    const modeChanged = previousKey.current !== changeKey;
    const scaleChanged = !sameScale(liveAxis.current, target);
    previousKey.current = changeKey;
    if (!modeChanged && !scaleChanged) return;
    if (onlyOnKeyChange && !modeChanged) {
      if (frame.current !== null) cancelAnimationFrame(frame.current);
      liveAxis.current = target;
      setAxis(target);
      frame.current = null;
      return;
    }

    setAnimateMarks(sameScale(liveAxis.current, target));
    if (frame.current !== null) cancelAnimationFrame(frame.current);
    const from = liveAxis.current;
    if (sameScale(from, target) || typeof window.matchMedia !== "function" ||
        window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      liveAxis.current = target;
      setAxis(target);
      frame.current = null;
      return;
    }

    const started = performance.now() + HOLD_MS;
    const animate = (now: number) => {
      if (now < started) {
        frame.current = requestAnimationFrame(animate);
        return;
      }
      const progress = Math.min(1, (now - started) / TRANSITION_MS);
      const eased = 1 - (1 - progress) ** 3;
      if (progress === 1) {
        liveAxis.current = target;
        setAxis(target);
        frame.current = null;
        return;
      }
      const lowerBound = from.lowerBound + (target.lowerBound - from.lowerBound) * eased;
      const upperBound = from.upperBound + (target.upperBound - from.upperBound) * eased;
      const step = getQuarterlyAxisScale([lowerBound, upperBound]).step;
      const firstTick = Math.ceil(lowerBound / step);
      const lastTick = Math.floor(upperBound / step);
      const ticks = Array.from({ length: Math.max(0, lastTick - firstTick + 1) }, (_, index) =>
        Number(((firstTick + index) * step).toPrecision(12)),
      );
      const next = { lowerBound, upperBound, step, ticks };
      liveAxis.current = next;
      setAxis(next);
      frame.current = requestAnimationFrame(animate);
    };
    frame.current = requestAnimationFrame(animate);
  }, [changeKey, onlyOnKeyChange, target.lowerBound, target.upperBound, target.step]);

  useLayoutEffect(() => () => {
    if (frame.current !== null) cancelAnimationFrame(frame.current);
  }, []);

  return { axis, animateMarks };
}
