/** Small numeric helpers shared by widgets. Ported from exam-summary-template src/lib/math.ts:
 *  only `fmt` and `range` are shared; the statistics functions (erf, normal / t / χ², …) stay with a
 *  stats subject if one is ever added (docs/TEMPLATE-NOTES.md §9). */

export function range(a: number, b: number): number[] {
  const out: number[] = []
  for (let i = a; i <= b; i++) out.push(i)
  return out
}

/** Compact number formatting for axis ticks and readouts. */
export function fmt(v: number): string {
  if (Math.abs(v - Math.round(v)) < 1e-9) return String(Math.round(v))
  const a = Math.abs(v)
  if (a >= 100) return v.toFixed(0)
  if (a >= 10) return v.toFixed(1)
  return v.toFixed(2).replace(/0+$/, '').replace(/\.$/, '')
}
