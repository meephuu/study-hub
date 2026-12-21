import type { ReactNode } from 'react'
import { buttonClass } from '../ui/Button'
import { Link } from 'react-router'

/* Ported from exam-summary-template src/components/layout/ComingSoon.tsx and made generic:
 * any module page or chapter that has no content yet ("เร็วๆ นี้" in the template, "Coming soon" in the hub). */

export function ComingSoon({
  title = 'Coming soon',
  children,
  back,
}: {
  title?: string
  /** what this page will hold */
  children?: ReactNode
  back?: { to: string; label: string }
}) {
  return (
    <div style={{ padding: 'var(--space-6) 0', maxWidth: 'var(--content-w)', marginInline: 'auto' }}>
      <p style={{ margin: 0, fontSize: 'var(--step-2)', fontWeight: 500 }}>{title}</p>
      {children && <p className="muted" style={{ margin: '6px 0 0' }}>{children}</p>}
      {back && (
        <Link to={back.to} className={buttonClass('ghost', 'sm')} style={{ marginTop: 'var(--space-4)' }}>
          {back.label}
        </Link>
      )}
    </div>
  )
}

/** Small inline badge for menu rows and list items. */
export function SoonBadge() {
  return (
    <span
      style={{
        fontSize: 11,
        fontWeight: 500,
        padding: '0 7px',
        borderRadius: 999,
        border: '1px solid var(--line)',
        color: 'var(--muted)',
        whiteSpace: 'nowrap',
      }}
    >
      Coming soon
    </span>
  )
}
