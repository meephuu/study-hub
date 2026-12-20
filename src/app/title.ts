import { useEffect } from 'react'
import { app } from './app.config'

/** document.title = `<page> · <subject short title> · Study Hub` (DESIGN §2.1) */
export function usePageTitle(...parts: (string | undefined | false)[]) {
  const title = [...parts.filter(Boolean), app.name].join(' · ')
  useEffect(() => {
    document.title = title
  }, [title])
}
