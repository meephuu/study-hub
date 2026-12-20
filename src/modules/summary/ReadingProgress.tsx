import { useScrollProgress } from '@/lib/hooks'

/* Ported from exam-summary-template src/components/layout/ReadingProgress.tsx: a thin bar at the top of the
 * window showing how far through the chapter you are. Changed: subject ink colour, above the sticky top bar. */
export function ReadingProgress() {
  const p = useScrollProgress()
  return (
    <div
      aria-hidden
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        height: 3,
        width: `${p * 100}%`,
        background: 'var(--ink)',
        zIndex: 31,
        pointerEvents: 'none',
      }}
    />
  )
}
