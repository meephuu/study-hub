import { useEffect } from 'react'
import { Link } from 'react-router'
import { app } from '../app.config'
import styles from './Placeholder.module.css'

/** M0 scaffold page: proves the build, fonts, theme tokens and routing. Replaced by Home in M1. */
export function Placeholder() {
  useEffect(() => {
    document.title = app.name
  }, [])
  return (
    <main className={styles.page}>
      <article className={styles.sheet}>
        <span className={styles.tab} aria-hidden />
        <h1 className={styles.title}>{app.name}</h1>
        <p className="muted">Scaffold (M0). The app shell comes in M1.</p>
        <p lang="th">ภาษาไทยแสดงด้วย Google Sans · Greek αβγ · tabular <span className="num">0123456789</span></p>
        <p>
          <Link to="/does-not-exist">Open a missing page</Link> to check the 404 and deep links.
        </p>
        <button className={styles.btn} onClick={() => {
          const root = document.documentElement
          root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark'
        }}>
          Toggle dark mode
        </button>
      </article>
    </main>
  )
}
