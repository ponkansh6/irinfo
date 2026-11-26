export type AmountUnit = "円" | "百万円" | "億円";

export type SignDisplay = "auto" | "always" | "never" | "exceptZero";

export interface FormatNumberOptions {
  fractionDigits?: number;
  signDisplay?: SignDisplay;
  fallback?: string;
}

const DEFAULT_FALLBACK = "—";

function resolveFractionDigits(
  fractionDigits: number | undefined,
  defaultDigits: number,
): number {
  const digits = fractionDigits ?? defaultDigits;
  if (!Number.isInteger(digits) || digits < 0) {
    throw new RangeError(
      `fractionDigits must be a non-negative integer: ${digits}`,
    );
  }
  return digits;
}

function defaultFractionDigits(value: number, unit: AmountUnit): number {
  return unit === "円" && !Number.isInteger(value) ? 2 : 0;
}

function formatNumber(
  value: number,
  fractionDigits: number,
  signDisplay: SignDisplay,
): string {
  return new Intl.NumberFormat("ja-JP", {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
    signDisplay,
  }).format(value);
}

function assertFinite(value: number): void {
  if (!Number.isFinite(value)) {
    throw new RangeError(`value must be finite: ${value}`);
  }
}

export function formatAmount(
  value: number | null,
  unit: AmountUnit,
  options: FormatNumberOptions = {},
): string {
  const {
    fractionDigits,
    signDisplay = "auto",
    fallback = DEFAULT_FALLBACK,
  } = options;

  if (value === null) {
    return fallback;
  }

  assertFinite(value);
  const digits = resolveFractionDigits(
    fractionDigits,
    defaultFractionDigits(value, unit),
  );
  return `${formatNumber(value, digits, signDisplay)}${unit}`;
}

export function formatPercent(
  value: number | null,
  options: FormatNumberOptions = {},
): string {
  const {
    fractionDigits,
    signDisplay = "auto",
    fallback = DEFAULT_FALLBACK,
  } = options;

  if (value === null) {
    return fallback;
  }

  assertFinite(value);
  const digits = resolveFractionDigits(fractionDigits, 1);
  return `${formatNumber(value, digits, signDisplay)}%`;
}

export function formatYoyPercent(
  value: number | null,
  options: FormatNumberOptions = {},
): string {
  const {
    fractionDigits,
    signDisplay = "exceptZero",
    fallback = DEFAULT_FALLBACK,
  } = options;

  return formatPercent(value, { fractionDigits, signDisplay, fallback });
}
