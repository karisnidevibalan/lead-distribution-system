/**
 * Returns the current billing/quota period string ("YYYY-MM") in Asia/Kolkata (IST).
 * Used for lazy monthly quota resets so UTC midnight never drifts Indian month boundaries.
 */
export function getCurrentISTPeriod(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
  }).formatToParts(date);

  const year = parts.find((p) => p.type === "year")?.value;
  const month = parts.find((p) => p.type === "month")?.value;
  return `${year}-${month}`;
}
