import { useEffect } from 'react'
import { Link, useLocation } from 'react-router'
import { app } from '../app.config'

/** Unknown path. Later milestones add "not in this subject" and unknown chapter / set / deck variants. */
export function NotFound() {
  const { pathname } = useLocation()
  useEffect(() => {
    document.title = `Not found · ${app.name}`
  }, [])
  return (
    <main style={{ padding: 'var(--space-7) var(--space-4)', maxWidth: 'var(--content-w)', margin: '0 auto' }}>
      <h1 style={{ fontSize: 'var(--step-4)', margin: 0 }}>Page not found</h1>
      <p className="muted">
        Nothing lives at <code>{pathname}</code>.
      </p>
      <Link to="/">Back to Home</Link>
    </main>
  )
}
