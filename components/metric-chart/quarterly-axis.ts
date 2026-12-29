export type AxisScale = {
  step: number;
  lowerBound: number;
  upperBound: number;
  ticks: readonly number[];
};

const AXIS_FACTORS = [1, 2, 2.5, 5, 10] as const;

function normalize(value: number): number {
  return Number(value.toPrecision(12));
}

function ticksBetween(lowerBound: number, upperBound: number, step: number) {
  const ticks: number[] = [];
  for (
    let tick = lowerBound;
    tick <= upperBound + step / 1000;
    tick = normalize(tick + step)
  ) {
    ticks.push(normalize(tick));
  }
  return ticks;
}

export function getQuarterlyAxisScale(values: readonly number[]): AxisScale {
  if (values.length === 0 || values.some((value) => !Number.isFinite(value))) {
    throw new RangeError("グラフの値が不正です");
  }

  const min = Math.min(0, ...values);
  const max = Math.max(0, ...values);
  if (min === 0 && max === 0) {
    return { step: 1, lowerBound: 0, upperBound: 4, ticks: [0, 1, 2, 3, 4] };
  }

  const rawStep = (max - min) / 4;
  const magnitude = 10 ** Math.floor(Math.log10(rawStep));
  const factor =
    AXIS_FACTORS.find((candidate) => rawStep / magnitude <= candidate) ?? 10;
  let step = normalize(factor * magnitude);
  let lowerBound = normalize(Math.floor(min / step) * step);
  let upperBound = normalize(Math.ceil(max / step) * step);
  let ticks = ticksBetween(lowerBound, upperBound, step);

  while (ticks.length > 6) {
    const index = AXIS_FACTORS.indexOf(
      Number((step / 10 ** Math.floor(Math.log10(step))).toFixed(6)) as (typeof AXIS_FACTORS)[number],
    );
    const nextFactor = AXIS_FACTORS[index + 1] ?? 1;
    const nextMagnitude = index === AXIS_FACTORS.length - 1 ? 10 ** (Math.floor(Math.log10(step)) + 1) : 10 ** Math.floor(Math.log10(step));
    step = normalize(nextFactor * nextMagnitude);
    lowerBound = normalize(Math.floor(min / step) * step);
    upperBound = normalize(Math.ceil(max / step) * step);
    ticks = ticksBetween(lowerBound, upperBound, step);
  }

  while (ticks.length < 4) {
    step = normalize(step / 2);
    lowerBound = normalize(Math.floor(min / step) * step);
    upperBound = normalize(Math.ceil(max / step) * step);
    ticks = ticksBetween(lowerBound, upperBound, step);
  }

  return { step, lowerBound, upperBound, ticks };
}

/** Keep round tick values while the visible bounds move between them. */
export function getAxisWithinBounds(lowerBound: number, upperBound: number): AxisScale {
  // An index range near 100 may exclude zero. Size its ticks by the visible span.
  const { step } = getQuarterlyAxisScale(
    lowerBound > 0 ? [upperBound - lowerBound] : [lowerBound, upperBound],
  );
  const first = Math.ceil(lowerBound / step);
  const last = Math.floor(upperBound / step);
  const ticks = Array.from({ length: last - first + 1 }, (_, i) => normalize((first + i) * step));
  return { lowerBound, upperBound, step, ticks };
}

export function formatTick(value: number): string {
  return new Intl.NumberFormat("ja-JP", { maximumFractionDigits: 2 }).format(value);
}

export function formatCompactTick(value: number, maximumFractionDigits = 2): string {
  if (value === 0) {
    return "0";
  }

  const compact = new Intl.NumberFormat("ja-JP", {
    maximumFractionDigits,
  });
  if (Math.abs(value) >= 1_000_000) {
    return `${compact.format(value / 1_000_000)}兆`;
  }
  return `${compact.format(value / 100)}億`;
}
