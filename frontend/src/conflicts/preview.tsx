import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import ConflictsPage from './ConflictsPage'

const root = document.getElementById('root')
if (!root) throw new Error('Conflicts page root not found')
createRoot(root).render(<StrictMode><ConflictsPage /></StrictMode>)
