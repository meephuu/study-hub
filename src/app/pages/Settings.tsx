import type { ThemeMode } from '@/styles/themes'
import { usePageTitle } from '../title'
import { useThemeMode } from '../ui'
import styles from './Settings.module.css'

const MODES: [ThemeMode, string][] = [
  ['light', 'Light'],
  ['dark', 'Dark'],
  ['auto', 'Follow system'],
]

/** Settings: theme now; export / import / reset progress arrive in M2. */
export function Settings() {
  usePageTitle('Settings')
  const [mode, setMode] = useThemeMode()
  return (
    <div className={styles.page}>
      <h1 className={styles.h1}>Settings</h1>
      <section className={styles.panel}>
        <h2>Appearance</h2>
        <div className={styles.seg} role="group" aria-label="Theme">
          {MODES.map(([m, label]) => (
            <button key={m} aria-pressed={mode === m} onClick={() => setMode(m)}>
              {label}
            </button>
          ))}
        </div>
        <p className="small">Light is the default. Dark mode uses a black background.</p>
      </section>
    </div>
  )
}
