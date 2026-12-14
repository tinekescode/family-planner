/** Local-date helpers. Dates travel as yyyy-mm-dd strings; weeks start on Monday. */

export function toIso(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function fromIso(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function addDays(iso: string, days: number): string {
  const d = fromIso(iso)
  d.setDate(d.getDate() + days)
  return toIso(d)
}

export function today(): string {
  return toIso(new Date())
}

export function mondayOf(iso: string): string {
  const d = fromIso(iso)
  const sinceMonday = (d.getDay() + 6) % 7
  return addDays(iso, -sinceMonday)
}

export function weekDays(monday: string): string[] {
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i))
}

const weekdayFmt = new Intl.DateTimeFormat('en-GB', { weekday: 'long' })
const shortFmt = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' })

export function weekdayName(iso: string): string {
  return weekdayFmt.format(fromIso(iso))
}

export function shortDate(iso: string): string {
  return shortFmt.format(fromIso(iso))
}

/** ISO-8601 week number, the way Dutch calendars show it. */
export function weekNumber(iso: string): number {
  const [y, m, day] = iso.split('-').map(Number)
  const d = new Date(Date.UTC(y, m - 1, day))
  const isoDay = d.getUTCDay() || 7
  d.setUTCDate(d.getUTCDate() + 4 - isoDay) // The Thursday of this week decides the year.
  const yearStart = Date.UTC(d.getUTCFullYear(), 0, 1)
  return Math.ceil(((d.getTime() - yearStart) / 86_400_000 + 1) / 7)
}
