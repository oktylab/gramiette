// The values in step with `dates`, null for a day without one.
export function along<R extends { date: string }>(
  dates: string[],
  rows: R[],
  valueOf: (row: R) => number | null,
): (number | null)[] {
  const byDate = new Map(rows.map((row) => [row.date, valueOf(row)]))
  return dates.map((date) => byDate.get(date) ?? null)
}
