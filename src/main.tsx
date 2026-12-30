import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/fraunces/opsz.css'
import '@fontsource-variable/manrope'
import './index.css'
import { isTauri } from '@/lib/platform'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// Offline shell + installable icon caching for the hosted PWA, production builds only.
// Packaged desktop/mobile apps carry their own assets and skip the service worker.
if (import.meta.env.PROD && 'serviceWorker' in navigator && !isTauri()) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {
      /* the app still runs fully without the offline cache */
    })
  })
}
