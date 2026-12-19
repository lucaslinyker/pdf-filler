import * as Sentry from '@sentry/react'
import { addDiagnosticsSink, getSessionId, type DiagnosticEvent } from './diagnostics'
import type { MonitoringConfig } from './monitoring'
import { scrubBreadcrumb, scrubEvent } from './sentry-scrub'

/**
 * Integração com o Sentry. Este módulo só é baixado (import dinâmico) quando
 * `VITE_SENTRY_DSN` está definido — sem DSN, o SDK nem entra no bundle carregado.
 *
 * Decisões de privacidade:
 * - `dataCollection` todo desligado, sem Session Replay, sem tracing, sem breadcrumbs
 *   automáticos (cliques/console/requisições).
 * - `defaultIntegrations: false`: os listeners globais do SDK ficam desligados;
 *   erros globais chegam SOMENTE pelo diagnóstico local, evitando captura dupla.
 * - Erros de validação esperados viram apenas breadcrumbs (caminho + código).
 */
export function initSentry(config: Required<Pick<MonitoringConfig, 'dsn'>> & MonitoringConfig): void {
  Sentry.init({
    dsn: config.dsn,
    environment: config.environment,
    release: config.release,
    // No SDK 11, `dataCollection` substitui `sendDefaultPii` e os padrões COLETAM dados.
    // Tudo desligado explicitamente.
    dataCollection: {
      userInfo: false,
      cookies: false,
      httpHeaders: false,
      httpBodies: [],
      urlQueryParams: false,
      graphQL: { document: false, variables: false },
      genAI: { inputs: false, outputs: false },
      mcp: { inputs: false, outputs: false },
      databaseQueryData: false,
      queues: false,
      stackFrameVariables: false,
      frameContextLines: 0,
    },
    // Mensagens de `fetch` não devem ser alteradas com o host da requisição.
    enhanceFetchErrorMessages: false,
    defaultIntegrations: false,
    integrations: [
      Sentry.eventFiltersIntegration(),
      Sentry.functionToStringIntegration(),
      Sentry.linkedErrorsIntegration(),
      Sentry.dedupeIntegration(),
    ],
    replaysSessionSampleRate: 0,
    replaysOnErrorSampleRate: 0,
    maxBreadcrumbs: 30,
    beforeSend: scrubEvent,
    beforeBreadcrumb: scrubBreadcrumb,
  })
  Sentry.setTag('session_id', getSessionId())
  // `replay`: envia também os eventos ocorridos antes do SDK terminar de carregar.
  addDiagnosticsSink(sentrySink, { replay: true })
}

function sentrySink(event: DiagnosticEvent, error?: unknown): void {
  const issues = event.issues?.map((i) => `${i.path}:${i.code}`).join(', ')

  if (event.severity === 'warning') {
    Sentry.addBreadcrumb({
      category: 'diagnostics',
      level: 'warning',
      message: event.event,
      data: { formType: event.formType, action: event.action, step: event.step, scope: event.scope, field: event.field, code: event.code, issues },
    })
    return
  }

  Sentry.withScope((scope) => {
    scope.setTags({
      diagnostic_event: event.event,
      form_type: event.formType,
      action: event.action,
      step: event.step,
      scope: event.scope,
      code: event.code,
      correlation_id: event.correlationId,
    })
    scope.setContext('diagnostics', {
      field: event.field,
      message: event.message,
      issues,
      source: event.source,
      ...event.details,
    })
    scope.setFingerprint(['{{ default }}', event.event])
    if (error instanceof Error) Sentry.captureException(error)
    else Sentry.captureMessage(`${event.event}: ${event.code ?? 'unknown'}`, 'error')
  })
}
