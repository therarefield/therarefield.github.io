import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { loadPrompts } from './data/index.ts'
import { App } from './ui/App.tsx'
import './ui/app.css'

// Start now, so they are usually here before anyone takes off. App reports a failure.
loadPrompts().catch(() => {})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
