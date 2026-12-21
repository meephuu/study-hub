/** Content hashes shared by the build (quiz render, content index) and the app (DESIGN §5.2 "outdated"). */

/** FNV-1a, 32 bit, hex: tiny and the same everywhere. */
export function fnv1a(s: string): string {
  let h = 0x811c9dc5
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  return (h >>> 0).toString(16).padStart(8, '0')
}

/** Changes when the choices or the accepted answers change; a reworded prompt or explanation keeps old answers valid. */
export const questionHash = (q: { choices: string[]; answer: number[] }) =>
  fnv1a(JSON.stringify({ c: q.choices.map((c) => c.trim()), a: [...q.answer].sort((x, y) => x - y) }))
