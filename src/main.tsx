import { lazy, StrictMode, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter, RouterProvider } from 'react-router'
import 'katex/dist/katex.min.css'
import './styles/fonts.css'
import './styles/theme.css'
import './styles/global.css'
import './styles/prose.css'
import { theme } from './app/app.config'
import { Root } from './app/Root'
import { Home } from './app/pages/Home'
import { NotFound } from './app/pages/NotFound'
import { Settings } from './app/pages/Settings'
import { SectionPage } from './app/subject/SectionPage'
import { SubjectLayout } from './app/subject/SubjectLayout'
import { registerStoreSchemas } from './app/storeSchemas'
import { getThemeMode } from './app/ui'
import { SUBJECTS } from './lib/content/registry'
import { applyTheme, applyThemeMode } from './styles/themes'

const KitchenSink = lazy(() => import('./app/pages/KitchenSink').then((m) => ({ default: m.KitchenSink })))

registerStoreSchemas()
applyTheme(theme, SUBJECTS.map((s) => ({ id: s.id, colors: s.colors })))
applyThemeMode(getThemeMode())

const router = createBrowserRouter([
  {
    element: <Root />,
    children: [
      { path: '/', element: <Home /> },
      { path: '/settings', element: <Settings /> },
      {
        path: '/kitchen-sink',
        element: (
          <Suspense fallback={null}>
            <KitchenSink />
          </Suspense>
        ),
      },
      {
        path: '/:subjectId',
        element: <SubjectLayout />,
        children: [
          { index: true, element: <SectionPage index /> },
          { path: ':section/*', element: <SectionPage /> },
        ],
      },
      { path: '*', element: <NotFound /> },
    ],
  },
])

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
)
