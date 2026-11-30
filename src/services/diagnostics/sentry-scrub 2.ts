import type { Breadcrumb, ErrorEvent } from '@sentry/react'
import { sanitizeMessage, sanitizeSource } from './sanitize'

/**
 * Última barreira antes de qualquer envio ao Sentry (`beforeSend`).
 * Mesmo que algo escape das camadas anteriores, aqui se remove tudo que
 * possa conter dado pessoal: usuário, request (exceto a URL sem query),
 * `extra`, breadcrumbs que não sejam do diagnóstico e o texto livre das
 * mensagens de exceção (sanitizado).
 */
export function scrubEvent(event: ErrorEvent): ErrorEvent {
  delete event.user
  delete event.extra
  delete event.server_name

  if (event.request) {
    const url = sanitizeSource(event.request.url)
    event.request = url ? { url } : undefined
  }

  if (event.message) event.message = sanitizeMessage(event.message)
  if (event.logentry) {
    event.logentry = { message: sanitizeMessage(event.logentry.message) }
  }

  for (const ex of event.exception?.values ?? []) {
    ex.value = sanitizeMessage(ex.value)
    for (const frame of ex.stacktrace?.frames ?? []) {
      delete frame.vars
      delete frame.pre_context
      delete frame.context_line
      delete frame.post_context
      if (frame.abs_path) frame.abs_path = sanitizeSource(frame.abs_path)
      if (frame.filename) frame.filename = sanitizeSource(frame.filename)
    }
  }

  if (event.breadcrumbs) event.breadcrumbs = event.breadcrumbs.filter((b) => scrubBreadcrumb(b) !== null)
  return event
}

/** Mantém só os breadcrumbs gerados pelo próprio diagnóstico (sem cliques, console ou requisições). */
export function scrubBreadcrumb(breadcrumb: Breadcrumb): Breadcrumb | null {
  return breadcrumb.category === 'diagnostics' ? breadcrumb : null
}
