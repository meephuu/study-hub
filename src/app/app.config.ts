import type { ThemeConfig } from '@/styles/themes'

/** Hub-level settings (the template's `site` minus everything that belongs to a subject). */
export const app = {
  /** shown at the top of the sidebar, no icon next to it (the icon is only the favicon) */
  name: 'Study Hub',
}

/** Hub theme. Light (white) is the default; dark mode uses a black desk. */
export const theme: ThemeConfig = {
  accent: 'ink',
  base: 'sheet',
}
