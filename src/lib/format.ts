const decimal = new Intl.NumberFormat("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const compact = new Intl.NumberFormat("en-IN", { notation: "compact", maximumFractionDigits: 1 });
const istTime = new Intl.DateTimeFormat("en-IN", {
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hour12: true,
  timeZone: "Asia/Kolkata",
});
const istClock = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Kolkata" });
const shortDate = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" });

export const formatNumber = (value: number) => decimal.format(value);

export const formatCompact = (value: number) => compact.format(value);

/** `+1,234.50`, `−12.00`, `0.00` (uses a true minus sign). */
export function formatSigned(value: number, suffix = ""): string {
  const sign = value > 0 ? "+" : value < 0 ? "\u2212" : "";
  return `${sign}${decimal.format(Math.abs(value))}${suffix}`;
}

/** `+1.2L`, `−45K` for OI and volume changes. */
export function formatSignedCompact(value: number): string {
  const sign = value > 0 ? "+" : value < 0 ? "\u2212" : "";
  return `${sign}${compact.format(Math.abs(value))}`;
}

export const formatIstTime = (iso: string) => `${istTime.format(new Date(iso))} IST`;

/** `14:35` in IST. */
export const formatClock = (iso: string) => istClock.format(new Date(iso));

/** `30 Dec` for an ISO date such as `2026-12-30`. */
export const formatShortDate = (isoDate: string) => shortDate.format(new Date(`${isoDate}T12:00:00+05:30`));

export const toneClass = (value: number) =>
  value > 0 ? "text-success" : value < 0 ? "text-danger" : "text-muted";
