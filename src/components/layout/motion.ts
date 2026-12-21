/* Small motion helpers for the shell (Phu: "smooth and quick", ~0.2–0.3 s). All of them respect
 * prefers-reduced-motion. Page moves use `left`/`top` on a relatively positioned element, not `transform`,
 * so position: fixed pieces inside a page (floating panel, toasts) stay where they are. */

export const EASE = 'cubic-bezier(.2,.8,.2,1)'

export const reducedMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * Page enter: `dir` 1 = slide in from the right (next section), -1 = from the left (previous section),
 * 0 = rise in (another subject or page).
 */
export function enterPage(el: HTMLElement | null, dir: -1 | 0 | 1) {
  if (!el || reducedMotion() || typeof el.animate !== 'function') return
  const from: Keyframe = dir === 0 ? { opacity: 0, top: '14px', left: '0px' } : { opacity: 0, top: '0px', left: `${dir * 28}px` }
  el.getAnimations().forEach((a) => a.cancel())
  el.style.position = 'relative'
  const a = el.animate([from, { opacity: 1, top: '0px', left: '0px' }], { duration: dir === 0 ? 300 : 260, easing: EASE })
  const done = () => (el.style.position = '')
  a.onfinish = done
  a.oncancel = done
}

/** Fade an element in (used to hide the sidebar's layout swap while it changes width). */
export function fadeIn(el: HTMLElement | null, duration = 220, delay = 40) {
  if (!el || reducedMotion() || typeof el.animate !== 'function') return
  el.animate([{ opacity: 0 }, { opacity: 1 }], { duration, delay, easing: 'ease-out', fill: 'backwards' })
}
