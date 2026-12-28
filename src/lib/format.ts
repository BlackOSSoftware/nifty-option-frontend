const decimal = new Intl.NumberFormat("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const compact = new Intl.NumberFormat("en-IN", { notation: "compact", maximumFractionDigits: 1 });
const istTime = new Intl.DateTimeFormat("en-IN", {
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hour12: true,
  timeZone: "Asia/Kolkata",
});

export const formatNumber = (value: number) => decimal.format(value);

export const formatCompact = (value: number) => compact.format(value);

/** `+1,234.50`, `−12.00`, `0.00` (uses a true minus sign). */
export function formatSigned(value: number, suffix = ""): string {
  const sign = value > 0 ? "+" : value < 0 ? "\u2212" : "";
  return `${sign}${decimal.format(Math.abs(value))}${suffix}`;
}

export const formatIstTime = (iso: string) => `${istTime.format(new Date(iso))} IST`;

export const toneClass = (value: number) =>
  value > 0 ? "text-success" : value < 0 ? "text-danger" : "text-muted";
