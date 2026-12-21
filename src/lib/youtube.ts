/** YouTube helpers shared by `validate` and the app (no browser APIs here). */

/** The video id in a YouTube URL (watch?v=, youtu.be/, /embed/, /shorts/, /live/), or null. */
export function youtubeIdFromUrl(url: string): string | null {
  let u: URL
  try {
    u = new URL(url)
  } catch {
    return null
  }
  const host = u.hostname.replace(/^(www|m|music)\./, '')
  const ok = (id: string | null | undefined) => (id && /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null)
  if (host === 'youtu.be') return ok(u.pathname.split('/')[1])
  if (host !== 'youtube.com' && host !== 'youtube-nocookie.com') return null
  if (u.pathname === '/watch') return ok(u.searchParams.get('v'))
  const m = /^\/(embed|shorts|live|v)\/([^/?#]+)/.exec(u.pathname)
  return m ? ok(m[2]) : null
}

/** "2:41", "1:02:05" */
export function formatTime(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const ss = String(s % 60).padStart(2, '0')
  return h ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`
}

/** Thumbnail URL (320 × 180) */
export const youtubeThumb = (id: string) => `https://i.ytimg.com/vi/${id}/mqdefault.jpg`
export const youtubeWatchUrl = (id: string, start?: number) => `https://www.youtube.com/watch?v=${id}${start ? `&t=${Math.floor(start)}s` : ''}`
