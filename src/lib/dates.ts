/**
 * Dates are local Asia/Bangkok (CLAUDE.md). Days are ISO 'YYYY-MM-DD' strings; arithmetic is done on
 * UTC midnights of those strings, so it never depends on the device's own time zone.
 */

export const TZ = 'Asia/Bangkok'
export type IsoDay = string
export type Weekday = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun'

const WEEKDAYS: Weekday[] = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat']
const DAY_MS = 86_400_000

const ymd = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' })

/** Today's day in Bangkok. `dayStartHour` moves the boundary (flashcards: 4 → a 1 a.m. session counts for yesterday). */
export function today(dayStartHour = 0, at: Date = new Date()): IsoDay {
  return ymd.format(new Date(at.getTime() - dayStartHour * 3_600_000))
}

const toUtc = (d: IsoDay) => Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10))
const fromUtc = (ms: number): IsoDay => new Date(ms).toISOString().slice(0, 10)

export const isIsoDay = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && fromUtc(toUtc(s)) === s

/** b − a in whole days */
export const daysBetween = (a: IsoDay, b: IsoDay) => Math.round((toUtc(b) - toUtc(a)) / DAY_MS)
export const addDays = (d: IsoDay, n: number): IsoDay => fromUtc(toUtc(d) + n * DAY_MS)
export const weekday = (d: IsoDay): Weekday => WEEKDAYS[new Date(toUtc(d)).getUTCDay()]

const fmt = (opts: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', ...opts })
const shortFmt = fmt({ weekday: 'short', day: 'numeric', month: 'short' })
const longFmt = fmt({ weekday: 'long', day: 'numeric', month: 'long' })
const fullFmt = fmt({ day: 'numeric', month: 'short', year: 'numeric' })

/** 'Sun 14 Mar' */
export const formatShort = (d: IsoDay) => shortFmt.format(toUtc(d)).replace(',', '')
/** 'Sunday, 20 December' */
export const formatLong = (d: IsoDay) => {
  const s = longFmt.format(toUtc(d))
  // en-GB gives 'Sunday 20 December'; add the comma after the weekday
  return s.replace(/^(\w+) /, '$1, ')
}
/** '14 Mar 2027' */
export const formatFull = (d: IsoDay) => fullFmt.format(toUtc(d))

/** ISO timestamp → its Bangkok day */
export const dayOf = (iso: string, dayStartHour = 0): IsoDay => today(dayStartHour, new Date(iso))
