import { useLocation } from 'react-router'
import { ComingSoon } from '@/components/layout/ComingSoon'
import { usePageTitle } from '../title'

/** Unknown path (inside the shell). Subjects add their own "not in this subject" variants. */
export function NotFound() {
  const { pathname } = useLocation()
  usePageTitle('Not found')
  return (
    <ComingSoon title="Page not found" back={{ to: '/', label: 'Back to Home' }}>
      Nothing lives at <code>{pathname}</code>.
    </ComingSoon>
  )
}
