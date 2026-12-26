import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/kanit/600-italic.css'
import '@fontsource/kanit/800-italic.css'
import '@fontsource-variable/albert-sans'
import './style.css'
import { App } from './App'
createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
