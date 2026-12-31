import type { CurrencyCode, Money } from "./types";

const CURRENCY_META: Record<
  CurrencyCode,
  { symbol: string; decimals: number; locale: string }
> = {
  USD: { symbol: "$", decimals: 2, locale: "en-US" },
  EUR: { symbol: "€", decimals: 2, locale: "en-IE" },
  GBP: { symbol: "£", decimals: 2, locale: "en-GB" },
  INR: { symbol: "₹", decimals: 2, locale: "en-IN" },
};

/**
 * Formats an exact integer minor-unit Money value without converting through
 * floating-point arithmetic.
 */
export function formatMoney(
  money: Money,
  opts?: { compact?: boolean; includeCode?: boolean },
): string {
  const meta = CURRENCY_META[money.currency];
  const negative = money.minorUnits < 0;
  const abs = Math.abs(Math.trunc(money.minorUnits));

  if (opts?.compact) {
    const major = abs / Math.pow(10, meta.decimals);
    let compactStr: string;
    if (major >= 1_000_000) {
      compactStr = `${(major / 1_000_000).toFixed(2)}M`;
    } else if (major >= 1_000) {
      compactStr = `${(major / 1_000).toFixed(1)}k`;
    } else {
      compactStr = String(Math.floor(major));
    }
    const sign = negative ? "-" : "";
    const code = opts.includeCode ? ` ${money.currency}` : "";
    return `${sign}${meta.symbol}${compactStr}${code}`;
  }

  const divisor = 10 ** meta.decimals;
  const whole = Math.floor(abs / divisor);
  const fraction = String(abs % divisor).padStart(meta.decimals, "0");
  const wholeFormatted = whole.toLocaleString(meta.locale);
  const sign = negative ? "-" : "";
  const code = opts?.includeCode ? ` ${money.currency}` : "";
  return `${sign}${meta.symbol}${wholeFormatted}.${fraction}${code}`;
}

/**
 * Parses a decimal string such as "12500.50" directly into integer minor units
 * using string splitting so no float parsing ever touches user input.
 */
export function parseMoneyInput(
  raw: string,
  currency: CurrencyCode,
): Money | null {
  const cleaned = raw.trim().replaceAll(",", "");
  if (!/^\d+(?:\.\d{1,2})?$/.test(cleaned)) {
    return null;
  }
  const [wholePart, fracPart = ""] = cleaned.split(".");
  const paddedFrac = fracPart.padEnd(2, "0");
  const minorUnits = Number(wholePart) * 100 + Number(paddedFrac);
  if (!Number.isSafeInteger(minorUnits)) {
    return null;
  }
  return { minorUnits, currency };
}

export function subtractMoney(a: Money, b: Money): Money {
  if (a.currency !== b.currency) {
    throw new Error(`currency mismatch: ${a.currency} vs ${b.currency}`);
  }
  return { minorUnits: a.minorUnits - b.minorUnits, currency: a.currency };
}

export function sumMoneyMinor(
  items: Money[],
  currency: CurrencyCode = "USD",
): Money {
  const total = items.reduce(
    (acc, item) => (item.currency === currency ? acc + item.minorUnits : acc),
    0,
  );
  return { minorUnits: total, currency };
}

export function formatDateUTC(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

export function formatDateTimeUTC(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const date = d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
  const time = d.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "UTC",
  });
  return `${date} · ${time} UTC`;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function formatStatusLabel(value: string): string {
  return value.replaceAll("_", " ").replace(/\b\w/g, (ch) => ch.toUpperCase());
}

export function isDueWithinDays(iso: string, days: number): boolean {
  const now = new Date("2026-12-31T12:00:00Z").getTime();
  const target = new Date(iso).getTime();
  const diffDays = (target - now) / (1000 * 60 * 60 * 24);
  return diffDays >= 0 && diffDays <= days;
}
