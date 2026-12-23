/** The date `days` business days after `from`, as YYYY-MM-DD in Israel. Fridays and Saturdays are skipped. */
export function addBusinessDays(from: Date, days: number) {
  // en-CA writes YYYY-MM-DD. The calendar day is Israel's, wherever the server runs.
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jerusalem" }).format(from);
  const date = new Date(`${today}T00:00:00Z`);
  for (let left = days; left > 0; ) {
    date.setUTCDate(date.getUTCDate() + 1);
    if (date.getUTCDay() !== 5 && date.getUTCDay() !== 6) left--;
  }
  return date.toISOString().slice(0, 10);
}
