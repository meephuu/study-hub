/* The tab icon: a graduation cap. White by default (public/favicon.svg, the same drawing as capSvg('#ffffff')),
 * and in the subject's highlighter colour (`colors.band`) on that subject's pages (Phu 2026-12-21).
 * A thin dark outline and a dark tassel keep it readable on light and dark tab bars and on any colour. */

/** the white cap; drawn inline like the subject ones, because browsers keep a stale favicon file for a long time */
export const DEFAULT_COLOR = '#ffffff'

export function capSvg(fill: string): string {
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">` +
    `<g fill="${fill}" stroke="#1a1a1a" stroke-width="1.6" stroke-linejoin="round">` +
    `<path d="M8.5 15.2v6.1c0 2.3 3.4 4.2 7.5 4.2s7.5-1.9 7.5-4.2v-6.1L16 18.6z"/>` +
    `<path d="M16 4.5 30.5 11 16 17.5 1.5 11z"/></g>` +
    `<path d="M16 11 26.3 14.2V22" fill="none" stroke="#1a1a1a" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>` +
    `<rect x="24.8" y="21" width="3" height="5.2" rx="1.2" fill="#1a1a1a"/>` +
    `<circle cx="16" cy="11" r="1.7" fill="#1a1a1a"/></svg>`
  )
}

/** Point the tab icon at the cap in `color`, or the white cap when there's no colour. */
export function setFavicon(color?: string) {
  const link = document.querySelector<HTMLLinkElement>('link[rel="icon"]') ?? document.head.appendChild(document.createElement('link'))
  link.rel = 'icon'
  link.type = 'image/svg+xml'
  const href = 'data:image/svg+xml,' + encodeURIComponent(capSvg(color ?? DEFAULT_COLOR))
  if (link.getAttribute('href') !== href) link.setAttribute('href', href)
}
