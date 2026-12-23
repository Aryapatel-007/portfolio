import { hydrateRoot, createRoot } from 'react-dom/client'
import App from './App'
import { set } from './lib/store'
import './styles/site.css'

// Known before the first effect runs, so nothing moves for people who asked for stillness.
set({ reduced: matchMedia('(prefers-reduced-motion: reduce)').matches })
try { if (localStorage.getItem('physics') === 'off') set({ physics: false }) } catch { /* private window */ }

const root = document.getElementById('root')!
if (root.firstElementChild) hydrateRoot(root, <App />)
else createRoot(root).render(<App />)
