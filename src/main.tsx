import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter, RouterProvider } from 'react-router'
import 'katex/dist/katex.min.css'
import './styles/fonts.css'
import './styles/theme.css'
import './styles/global.css'
import { theme } from './app/app.config'
import { NotFound } from './app/pages/NotFound'
import { Placeholder } from './app/pages/Placeholder'
import { applyTheme } from './styles/themes'

applyTheme(theme)

const router = createBrowserRouter([
  { path: '/', element: <Placeholder /> },
  { path: '*', element: <NotFound /> },
])

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
)
