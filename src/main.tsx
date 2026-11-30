import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { ErrorBoundary } from './components/layout/ErrorBoundary'
import { getRecentDiagnostics } from './services/diagnostics/diagnostics'
import { installGlobalErrorHandlers } from './services/diagnostics/global-handlers'
import { initMonitoring } from './services/diagnostics/monitoring'
import './index.css'

// Fora do ciclo do React: registrado uma única vez, antes do primeiro render.
installGlobalErrorHandlers()
void initMonitoring()

// Em desenvolvimento: `__pdfFillerDiagnostics()` no console lista os últimos eventos (só metadados).
if (import.meta.env.DEV) Object.assign(window, { __pdfFillerDiagnostics: getRecentDiagnostics })

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary area="app">
      <App />
    </ErrorBoundary>
  </StrictMode>,
)
