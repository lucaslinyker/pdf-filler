import { errorName, sanitizeMessage, sanitizeStack } from './sanitize'
import { isIssueError, summarizeIssues } from './validation'

/**
 * Diagnóstico centralizado do PDF Filler.
 *
 * Regra de ouro: aqui só entram METADADOS TÉCNICOS (nome do evento, etapa,
 * ação, código, caminho do campo, tipo do valor, mensagem sanitizada).
 * Nenhum valor digitado no formulário deve ser passado para estas funções.
 *
 * Os eventos vão para o console, para um buffer em memória (consultável em
 * desenvolvimento) e para "sinks" opcionais — hoje, o Sentry, quando
 * configurado. Nada é persistido em localStorage/sessionStorage.
 */

export type DiagnosticEventName =
  | 'validation_error'
  | 'validation_mismatch'
  | 'navigation_error'
  | 'pdf_generation_error'
  | 'pdf_preview_error'
  | 'template_load_error'
  | 'unhandled_error'
  | 'unhandled_rejection'
  | 'react_render_error'

export type DiagnosticAction =
  | 'next'
  | 'generate'
  | 'preview'
  | 'load_template'
  | 'render'
  | 'global'

/** `warning`: falha esperada (ex.: campo com formato inválido). `error`: falha inesperada da aplicação. */
export type DiagnosticSeverity = 'warning' | 'error'

/** Ficha em preenchimento — permite separar os eventos de cada formulário. */
export type FormType = 'covid' | 'dengue'

export type FormStepId = 'identification' | 'residence' | 'clinical' | 'closure' | 'severity' | 'review'

export interface ValidationIssueSummary {
  /** Caminho completo do campo, ex.: `clinical.notificationDate`. */
  path: string
  /** Código do Zod (`custom`, `invalid_type`, `too_big`…). */
  code: string
  /** Mensagem já sanitizada. */
  message?: string
  /** Tipo esperado pelo schema (somente `invalid_type`). */
  expected?: string
  /** Tipo do valor recebido (`undefined`, `string`, `array`…) — nunca o valor. */
  received?: string
}

export type DiagnosticDetails = Record<string, string | number | boolean | undefined>

export interface DiagnosticEvent {
  event: DiagnosticEventName
  severity: DiagnosticSeverity
  timestamp: string
  /** Identifica a carga da página (muda a cada recarregamento). */
  sessionId: string
  /** Agrupa eventos de uma mesma operação (ex.: validação + falha de geração). */
  correlationId: string
  formType?: FormType
  step?: FormStepId
  action?: DiagnosticAction
  /** `step`: validação de uma etapa; `form`: validação do formulário inteiro. */
  scope?: 'step' | 'form'
  code?: string
  field?: string
  message?: string
  errorName?: string
  source?: { file?: string; line?: number; column?: number }
  stack?: string
  issues?: ValidationIssueSummary[]
  details?: DiagnosticDetails
}

export type DiagnosticInput = Omit<DiagnosticEvent, 'timestamp' | 'sessionId' | 'correlationId' | 'severity'> & {
  correlationId?: string
  severity?: DiagnosticSeverity
}

/** Destino adicional dos eventos (ex.: Sentry). Recebe o erro original apenas para a pilha de chamadas. */
export type DiagnosticSink = (event: DiagnosticEvent, error?: unknown) => void

const BUFFER_SIZE = 50
const PREFIX = '[PDF Filler]'

const randomId = (): string => {
  const c = globalThis.crypto
  if (c && typeof c.randomUUID === 'function') return c.randomUUID()
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

interface State {
  sessionId: string
  formType?: FormType
  step?: FormStepId
  buffer: DiagnosticEvent[]
  /** Erros originais de cada evento do buffer, para repassar a sinks registrados depois. */
  bufferErrors: WeakMap<DiagnosticEvent, unknown>
  sinks: Set<DiagnosticSink>
  reported: WeakSet<object>
  console: boolean
}

const createState = (): State => ({
  sessionId: randomId(),
  buffer: [],
  bufferErrors: new WeakMap(),
  sinks: new Set(),
  reported: new WeakSet(),
  console: true,
})

let state = createState()

export const newCorrelationId = (): string => randomId().slice(0, 8)

export const getSessionId = (): string => state.sessionId

/** Ficha e etapa atuais, anexadas automaticamente a todos os eventos. */
export function setDiagnosticsContext(ctx: { formType?: FormType; step?: FormStepId }): void {
  state.formType = ctx.formType
  state.step = ctx.step
}

export function configureDiagnostics(options: { console?: boolean }): void {
  if (options.console !== undefined) state.console = options.console
}

/** Registra um destino adicional. Com `replay`, recebe também os eventos já ocorridos. */
export function addDiagnosticsSink(sink: DiagnosticSink, options: { replay?: boolean } = {}): () => void {
  state.sinks.add(sink)
  if (options.replay) for (const e of state.buffer) safeSink(sink, e, state.bufferErrors.get(e))
  return () => state.sinks.delete(sink)
}

/** Cópia dos últimos eventos (somente metadados). */
export const getRecentDiagnostics = (): DiagnosticEvent[] => state.buffer.map((e) => ({ ...e }))

/** Indica se este objeto de erro já foi registrado por algum mecanismo. */
export const wasReported = (error: unknown): boolean =>
  typeof error === 'object' && error !== null && state.reported.has(error)

export function logDiagnostic(input: DiagnosticInput, error?: unknown): DiagnosticEvent {
  const { correlationId, severity, ...rest } = input
  const event: DiagnosticEvent = {
    ...rest,
    formType: input.formType ?? state.formType,
    step: input.step ?? state.step,
    severity: severity ?? (input.event === 'validation_error' ? 'warning' : 'error'),
    timestamp: new Date().toISOString(),
    sessionId: state.sessionId,
    correlationId: correlationId ?? newCorrelationId(),
  }

  state.buffer.push(event)
  if (error !== undefined) state.bufferErrors.set(event, error)
  if (state.buffer.length > BUFFER_SIZE) state.buffer.shift()

  if (state.console) {
    const write = event.severity === 'warning' ? console.warn : console.error
    write(formatDiagnostic(event), event)
  }
  for (const sink of state.sinks) safeSink(sink, event, error)
  return event
}

/**
 * Registra uma exceção. Retorna `false` se o mesmo erro já foi registrado
 * (evita duplicidade entre Error Boundary, listeners globais e try/catch).
 */
export function reportError(
  event: DiagnosticEventName,
  error: unknown,
  context: Omit<DiagnosticInput, 'event' | 'message' | 'errorName' | 'stack'> = {},
): boolean {
  if (wasReported(error)) return false
  if (typeof error === 'object' && error !== null) state.reported.add(error)

  // Erro de validação lançado como exceção (ex.: ZodError): a mensagem dele é o
  // JSON das issues; registra-se apenas caminho/código de cada uma.
  const validation = isIssueError(error)
  const message = validation
    ? `${errorName(error)} com ${error.issues.length} issue(s)`
    : error instanceof Error
      ? error.message
      : typeof error === 'string'
        ? error
        : undefined
  logDiagnostic(
    {
      ...context,
      event,
      code: context.code ?? errorName(error),
      errorName: errorName(error),
      message: sanitizeMessage(message),
      stack: sanitizeStack(error),
      issues: context.issues ?? (validation ? summarizeIssues(error.issues) : undefined),
    },
    error,
  )
  return true
}

/** Texto legível para o console. */
export function formatDiagnostic(e: DiagnosticEvent): string {
  const lines = [`${PREFIX} ${e.event}`]
  const kv: [string, unknown][] = [
    ['Action', e.action],
    ['Form', e.formType],
    ['Step', e.step],
    ['Scope', e.scope],
    ['Code', e.code],
    ['Field', e.field],
    ['Message', e.message],
    ['Correlation', e.correlationId],
  ]
  for (const [k, v] of kv) if (v !== undefined) lines.push(`${k}: ${String(v)}`)
  if (e.source?.file) lines.push(`Source: ${e.source.file}:${e.source.line ?? '?'}:${e.source.column ?? '?'}`)
  if (e.issues?.length) {
    lines.push('Issues:')
    for (const i of e.issues) {
      lines.push(`- path: ${i.path}`, `  code: ${i.code}`)
      if (i.expected) lines.push(`  expected: ${i.expected}`)
      if (i.received) lines.push(`  received: ${i.received}`)
      if (i.message) lines.push(`  message: ${i.message}`)
    }
  }
  return lines.join('\n')
}

function safeSink(sink: DiagnosticSink, event: DiagnosticEvent, error?: unknown) {
  try {
    sink(event, error)
  } catch {
    // Um destino com problema nunca pode derrubar a aplicação nem gerar novo evento.
  }
}

/** Somente para testes. */
export function resetDiagnosticsForTests(): void {
  state = createState()
}
