import { describe, expect, it } from 'vitest'
import { formatTime, youtubeIdFromUrl } from './youtube'

describe('youtubeIdFromUrl', () => {
  it('reads the common URL shapes', () => {
    expect(youtubeIdFromUrl('https://www.youtube.com/watch?v=abcdefghijk&t=30s')).toBe('abcdefghijk')
    expect(youtubeIdFromUrl('https://youtu.be/abcdefghijk?si=x')).toBe('abcdefghijk')
    expect(youtubeIdFromUrl('https://www.youtube.com/embed/abcdefghijk')).toBe('abcdefghijk')
    expect(youtubeIdFromUrl('https://m.youtube.com/shorts/abcdefghijk')).toBe('abcdefghijk')
  })
  it('returns null for other pages', () => {
    expect(youtubeIdFromUrl('https://www.ets.org/toeic.html')).toBeNull()
    expect(youtubeIdFromUrl('https://www.youtube.com/@ETS')).toBeNull()
    expect(youtubeIdFromUrl('not a url')).toBeNull()
  })
})

describe('formatTime', () => {
  it('formats seconds as m:ss or h:mm:ss', () => {
    expect(formatTime(161)).toBe('2:41')
    expect(formatTime(5)).toBe('0:05')
    expect(formatTime(3725)).toBe('1:02:05')
  })
})
