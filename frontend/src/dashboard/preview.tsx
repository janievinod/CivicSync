import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import CoordinationDashboard from './CoordinationDashboard'
const root = document.getElementById('coordination-root')
if (!root) throw new Error('Coordination preview root not found')
createRoot(root).render(<StrictMode><CoordinationDashboard /></StrictMode>)
