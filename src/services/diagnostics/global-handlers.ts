import { logDiagnostic, reportError } from './diagnostics'
import { errorName, sanitizeMessage, sanitizeSource } from './sanitize'

/** Subconjunto de `window` usado aqui (permite testar com um `EventTarget`). */
type GlobalTarget = Pick<EventTarget, 'addEventListener' | 'removeEventListener'>

interface ErrorEventLike extends Event {
  message?: string
  filename?: string
  lineno?: number
  colno?: number
  error?: unknown
}

interface RejectionEventLike extends Event {
  reason?: unknown
}

let installed: { target: GlobalTarget; uninstall: () => void } | null = null

/**
 * Registra `error` e `unhandledrejection` UMA única vez (chamada no bootstrap,
 * em `main.tsx`, fora do ciclo de render — imune ao duplo efeito do StrictMode).
 * Chamadas repetidas devolvem a mesma função de remoção.
 */
export function installGlobalErrorHandlers(target: GlobalTarget = window): () => void {
  if (installed) return installed.uninstall

  const onError = (ev: Event) => {
    const e = ev as ErrorEventLike
    const context = {
      action: 'global' as const,
      source: { file: sanitizeSource(e.filename), line: e.lineno, column: e.colno },
    }
    const record = () => {
      if (e.error !== undefined && e.error !== null) {
        reportError('unhandled_error', e.error, context)
      } else {
        // Ex.: "Script error." de scripts de outra origem — sem objeto de erro.
        logDiagnostic({ ...context, event: 'unhandled_error', code: 'ErrorEvent', message: sanitizeMessage(e.message) })
      }
    }
    // Em desenvolvimento o React 18 também repassa ao `window` erros já
    // capturados por um Error Boundary. Adiar o registro deixa o boundary
    // registrar primeiro (como `react_render_error`) e evita duplicidade.
    setTimeout(record, 0)
  }

  const onRejection = (ev: Event) => {
    const reason = (ev as RejectionEventLike).reason
    reportError('unhandled_rejection', reason ?? 'rejeição sem motivo', { action: 'global', code: errorName(reason) })
  }

  target.addEventListener('error', onError)
  target.addEventListener('unhandledrejection', onRejection)

  const uninstall = () => {
    target.removeEventListener('error', onError)
    target.removeEventListener('unhandledrejection', onRejection)
    installed = null
  }
  installed = { target, uninstall }
  return uninstall
}
