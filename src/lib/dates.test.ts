import { describe, expect, it } from 'vitest'
import { addDays, dayOf, daysBetween, formatLong, formatShort, isIsoDay, today, weekday } from './dates'

describe('Bangkok days', () => {
  it('uses Asia/Bangkok, not the device zone', () => {
    // 2026-12-20 18:30 UTC = 2026-12-21 01:30 in Bangkok
    const t = new Date('2026-12-20T18:30:00Z')
    expect(today(0, t)).toBe('2026-12-21')
  })
  it('moves the day boundary with dayStartHour (04:00 for flashcards)', () => {
    const t = new Date('2026-12-20T18:30:00Z') // 01:30 Bangkok
    expect(today(4, t)).toBe('2026-12-20')
    expect(today(4, new Date('2026-12-20T21:00:00Z'))).toBe('2026-12-21') // 04:00 Bangkok
  })
  it('does day arithmetic across months and years', () => {
    expect(daysBetween('2026-12-20', '2027-03-14')).toBe(84)
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2027-03-01', -1)).toBe('2027-02-28')
    expect(weekday('2026-12-20')).toBe('sun')
  })
  it('formats like the mockup', () => {
    expect(formatShort('2027-03-14')).toBe('Sun 14 Mar')
    expect(formatLong('2026-12-20')).toBe('Sunday, 20 December')
  })
  it('validates ISO days', () => {
    expect(isIsoDay('2027-02-28')).toBe(true)
    expect(isIsoDay('2027-02-30')).toBe(false)
    expect(isIsoDay('2027-2-3')).toBe(false)
  })
  it('maps timestamps to Bangkok days', () => {
    expect(dayOf('2026-12-20T17:59:00Z')).toBe('2026-12-21')
  })
})
