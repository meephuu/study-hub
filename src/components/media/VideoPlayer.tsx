import { useCallback, useEffect, useImperativeHandle, useRef, useState, type Ref } from 'react'
import { Icon } from '@/components/ui/Icon'
import { formatTime, youtubeWatchUrl } from '@/lib/youtube'
import { loadYouTubeApi, STATE, type YTPlayer } from './youtubeApi'
import s from './VideoPlayer.module.css'

export interface VideoPlayerHandle {
  /** jump to a time (seconds) and play */
  seek(seconds: number): void
}

interface Props {
  videoId: string
  /** where the video starts (seconds) */
  start?: number
  /** for the frame's accessible name */
  title: string
  /** called once, the first time the video plays */
  onFirstPlay?: () => void
  /** Space / ← / L shortcuts on the whole page (default on) */
  keys?: boolean
  ref?: Ref<VideoPlayerHandle>
}

const RATES = [0.75, 1, 1.25] as const

const typing = (t: EventTarget | null) => {
  const el = t as HTMLElement | null
  return !!el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))
}

/**
 * An embedded YouTube video (youtube-nocookie.com) with study controls: −5 s, speed 0.75 / 1 / 1.25, an A–B loop,
 * and `seek()` for timestamp buttons. The IFrame API loads on demand; no autoplay. When the embed can't play
 * (script blocked, video removed or not embeddable) it shows "Open on YouTube" instead.
 * Keys: Space play/pause, ← back 5 s, L loop (set A → set B → clear).
 */
export function VideoPlayer({ videoId, start = 0, title, onFirstPlay, keys = true, ref }: Props) {
  const wrap = useRef<HTMLDivElement>(null)
  const player = useRef<YTPlayer | null>(null)
  const [ready, setReady] = useState(false)
  const [failed, setFailed] = useState(false)
  const [playing, setPlaying] = useState(false)
  const [rate, setRate] = useState(1)
  const [time, setTime] = useState(start)
  const [duration, setDuration] = useState(0)
  const [loopA, setLoopA] = useState<number | null>(null)
  const [loopB, setLoopB] = useState<number | null>(null)
  const pending = useRef<number | null>(null)
  const played = useRef(false)
  const firstPlay = useRef(onFirstPlay)
  firstPlay.current = onFirstPlay
  const loop = useRef<{ a: number | null; b: number | null }>({
    a: null,
    b: null,
  })
  loop.current = { a: loopA, b: loopB }

  // create the player (and tear it down when the video changes)
  useEffect(() => {
    let cancelled = false
    const box = wrap.current
    const host = document.createElement('div')
    box?.appendChild(host)
    setReady(false)
    setFailed(false)
    setPlaying(false)
    loadYouTubeApi().then(
      (YT) => {
        if (cancelled) return
        player.current = new YT.Player(host, {
          videoId,
          host: 'https://www.youtube-nocookie.com',
          width: '100%',
          height: '100%',
          playerVars: {
            start: Math.floor(start),
            rel: 0,
            playsinline: 1,
            autoplay: 0,
            modestbranding: 1,
            origin: window.location.origin,
          },
          events: {
            onReady: (e) => {
              if (cancelled) return
              setReady(true)
              setDuration(e.target.getDuration() || 0)
              if (pending.current !== null) {
                e.target.seekTo(pending.current, true)
                e.target.playVideo()
                pending.current = null
              }
            },
            onStateChange: (e) => {
              const on = e.data === STATE.PLAYING
              setPlaying(on)
              if (on) {
                setDuration(e.target.getDuration() || 0)
                if (!played.current) {
                  played.current = true
                  firstPlay.current?.()
                }
              }
            },
            onError: () => !cancelled && setFailed(true),
            onPlaybackRateChange: (e) => setRate(e.data),
          },
        })
      },
      () => !cancelled && setFailed(true),
    )
    return () => {
      cancelled = true
      player.current?.destroy()
      player.current = null
      host.remove()
      box?.replaceChildren()
    }
  }, [videoId, start])

  // clock + A–B loop
  useEffect(() => {
    if (!ready) return
    const id = window.setInterval(() => {
      const p = player.current
      if (!p) return
      const t = p.getCurrentTime() || 0
      setTime((prev) => (Math.floor(prev) === Math.floor(t) ? prev : t))
      const { a, b } = loop.current
      if (a !== null && b !== null && t >= b) p.seekTo(a, true)
    }, 200)
    return () => window.clearInterval(id)
  }, [ready])

  const seek = useCallback(
    (sec: number) => {
      const p = player.current
      if (!p || !ready) {
        pending.current = sec
        return
      }
      p.seekTo(Math.max(0, sec), true)
      p.playVideo()
      setTime(sec)
    },
    [ready],
  )
  useImperativeHandle(ref, () => ({ seek }), [seek])

  const toggle = useCallback(() => {
    const p = player.current
    if (!p) return
    if (p.getPlayerState() === STATE.PLAYING) p.pauseVideo()
    else p.playVideo()
  }, [])
  const back5 = useCallback(() => {
    const p = player.current
    if (!p) return
    const t = Math.max(0, (p.getCurrentTime() || 0) - 5)
    p.seekTo(t, true)
    setTime(t)
  }, [])
  const speed = (r: number) => {
    player.current?.setPlaybackRate(r)
    setRate(r)
  }
  const cycleLoop = useCallback(() => {
    const t = player.current?.getCurrentTime() ?? 0
    const { a, b } = loop.current
    if (a === null) setLoopA(t)
    else if (b === null) {
      if (t <= a + 0.5) return // B must come after A
      setLoopB(t)
    } else {
      setLoopA(null)
      setLoopB(null)
    }
  }, [])

  useEffect(() => {
    if (!keys || !ready) return
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || typing(e.target)) return
      const onControl = e.target instanceof HTMLButtonElement || e.target instanceof HTMLAnchorElement
      if (e.key === ' ' && !onControl) {
        e.preventDefault()
        toggle()
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault()
        back5()
      } else if (e.key.toLowerCase() === 'l') {
        e.preventDefault()
        cycleLoop()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [keys, ready, toggle, back5, cycleLoop])

  const watch = youtubeWatchUrl(videoId, time > 1 ? time : start)
  const loopLabel = loopA === null ? 'Loop A–B' : loopB === null ? `Set B (A ${formatTime(loopA)})` : `Loop ${formatTime(loopA)}–${formatTime(loopB)}`

  return (
    <div className={s.player}>
      <div className={s.frame}>
        <div ref={wrap} className={s.embed} title={title} />
        {!ready && !failed && <div className={s.loading}>Loading video…</div>}
        {failed && (
          <div className={s.failed}>
            <p>This video can't play inside the site.</p>
            <a className={s.openYt} href={watch} target="_blank" rel="noopener noreferrer">
              Open on YouTube <Icon name="external" size={16} />
            </a>
          </div>
        )}
      </div>
      <div className={s.controls} role="toolbar" aria-label="Video controls">
        <button
          type="button"
          className={s.btn}
          onClick={toggle}
          disabled={!ready}
          aria-label={playing ? 'Pause (Space)' : 'Play (Space)'}
          title={playing ? 'Pause (Space)' : 'Play (Space)'}
        >
          <Icon name={playing ? 'pause' : 'play'} size={18} />
        </button>
        <button type="button" className={s.btn} onClick={back5} disabled={!ready} title="Back 5 seconds (←)">
          <Icon name="back5" size={18} />
          <span>5 s</span>
        </button>
        <div className={s.seg} role="group" aria-label="Speed">
          {RATES.map((r) => (
            <button key={r} type="button" aria-pressed={rate === r} disabled={!ready} onClick={() => speed(r)}>
              {r}×
            </button>
          ))}
        </div>
        <button
          type="button"
          className={`${s.btn} ${loopA !== null ? s.on : ''}`}
          onClick={cycleLoop}
          disabled={!ready}
          aria-pressed={loopB !== null}
          title={loopA === null ? 'Set the loop start A (L)' : loopB === null ? 'Set the loop end B (L)' : 'Clear the loop (L)'}
        >
          <Icon name="loop" size={18} />
          <span className="num">{loopLabel}</span>
        </button>
        <span className={`${s.time} num`} aria-live="off">
          {formatTime(time)}
          {duration > 0 && <span className={s.dur}> / {formatTime(duration)}</span>}
        </span>
        <a className={s.ext} href={watch} target="_blank" rel="noopener noreferrer" title="Open on YouTube">
          YouTube <Icon name="external" size={14} />
        </a>
      </div>
    </div>
  )
}
