import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { z } from 'zod'
import { ErrorBoundary } from '../../components/layout/ErrorBoundary'
import { createSampleForm } from '../../features/notification/notification.defaults'
import { generatePdfSafely } from '../../hooks/usePdfGeneration'
import {
  addDiagnosticsSink,
  configureDiagnostics,
  getRecentDiagnostics,
  logDiagnostic,
  reportError,
  resetDiagnosticsForTests,
  setDiagnosticsContext,
} from './diagnostics'
import { installGlobalErrorHandlers } from './global-handlers'
import { initMonitoring, readMonitoringConfig } from './monitoring'
import { sanitizeMessage, sanitizeSource, sanitizeStack } from './sanitize'
import { scrubEvent } from './sentry-scrub'

beforeEach(() => {
  resetDiagnosticsForTests()
  configureDiagnostics({ console: false })
})
afterEach(() => {
  vi.restoreAllMocks()
  vi.useRealTimers()
})

describe('sanitização', () => {
  it('remove trechos entre aspas, números longos e e-mails', () => {
    expect(sanitizeMessage('WinAnsi cannot encode "ç" (0x00e7)')).toBe('WinAnsi cannot encode [redacted] (0x00e7)')
    expect(sanitizeMessage('CPF 123.456.789-09 inválido')).toBe('CPF [n] inválido')
    expect(sanitizeMessage('tel (17) 99999-0000')).toBe('tel ([n]')
    expect(sanitizeMessage('contato fulano@exemplo.com')).toBe('contato [email]')
    expect(sanitizeMessage('Máximo de 60 caracteres')).toBe('Máximo de 60 caracteres')
    expect(sanitizeMessage(undefined)).toBeUndefined()
  })

  it('remove query string e hash de URLs', () => {
    expect(sanitizeSource('http://localhost:5173/src/App.tsx?t=123#x')).toBe('http://localhost:5173/src/App.tsx')
  })

  it('a pilha não repete a mensagem original', () => {
    const e = new Error('mensagem com "dado"')
    expect(sanitizeStack(e)).not.toContain('dado')
  })
})

describe('logger', () => {
  it('preenche data, sessão, correlação e etapa atual', () => {
    setDiagnosticsContext({ step: 'clinical' })
    const e = logDiagnostic({ event: 'validation_error', action: 'next' })
    expect(e).toMatchObject({ event: 'validation_error', severity: 'warning', step: 'clinical', action: 'next' })
    expect(new Date(e.timestamp).toISOString()).toBe(e.timestamp)
    expect(e.sessionId).toBeTruthy()
    expect(e.correlationId).toBeTruthy()
  })

  it('não registra o mesmo erro duas vezes', () => {
    const err = new Error('x')
    expect(reportError('react_render_error', err)).toBe(true)
    expect(reportError('unhandled_error', err)).toBe(false)
    expect(getRecentDiagnostics()).toHaveLength(1)
  })

  it('ZodError lançado vira lista de caminho/código, sem o conteúdo', () => {
    const r = z.object({ cpf: z.string().length(11) }).safeParse({ cpf: '98765' })
    reportError('unhandled_rejection', r.error)
    const [e] = getRecentDiagnostics()
    expect(e.issues).toEqual([expect.objectContaining({ path: 'cpf', code: 'too_small' })])
    expect(e.message).toBe('ZodError com 1 issue(s)')
    expect(JSON.stringify(e)).not.toContain('98765')
  })

  it('sink com defeito não derruba o registro', () => {
    addDiagnosticsSink(() => {
      throw new Error('sink quebrado')
    })
    expect(() => logDiagnostic({ event: 'unhandled_error' })).not.toThrow()
  })

  it('sink registrado depois recebe os eventos anteriores com replay', () => {
    logDiagnostic({ event: 'unhandled_error', code: 'A' })
    const sink = vi.fn()
    addDiagnosticsSink(sink, { replay: true })
    expect(sink).toHaveBeenCalledWith(expect.objectContaining({ code: 'A' }), undefined)
  })
})

describe('captura global', () => {
  it('registra erros JavaScript e rejeições não tratadas uma única vez', async () => {
    vi.useFakeTimers()
    const target = new EventTarget()
    const uninstall = installGlobalErrorHandlers(target)
    expect(installGlobalErrorHandlers(target)).toBe(uninstall) // idempotente

    const error = new TypeError('quebrou com "segredo"')
    target.dispatchEvent(
      Object.assign(new Event('error'), {
        error,
        message: error.message,
        filename: 'http://localhost/assets/index.js?v=1',
        lineno: 10,
        colno: 5,
      }),
    )
    target.dispatchEvent(Object.assign(new Event('unhandledrejection'), { reason: new RangeError('rejeitou') }))
    vi.runAllTimers()

    const events = getRecentDiagnostics()
    expect(events.map((e) => e.event)).toEqual(['unhandled_rejection', 'unhandled_error'])
    expect(events[1]).toMatchObject({
      code: 'TypeError',
      message: 'quebrou com [redacted]',
      source: { file: 'http://localhost/assets/index.js', line: 10, column: 5 },
    })
    expect(events[0]).toMatchObject({ code: 'RangeError', message: 'rejeitou' })

    uninstall()
    target.dispatchEvent(Object.assign(new Event('unhandledrejection'), { reason: 'depois' }))
    expect(getRecentDiagnostics()).toHaveLength(2)
  })

  it('erro já registrado pelo Error Boundary não é duplicado pelo listener global', () => {
    vi.useFakeTimers()
    const target = new EventTarget()
    const uninstall = installGlobalErrorHandlers(target)
    const error = new Error('render')
    target.dispatchEvent(Object.assign(new Event('error'), { error }))
    reportError('react_render_error', error) // o boundary registra antes do timer
    vi.runAllTimers()
    expect(getRecentDiagnostics().map((e) => e.event)).toEqual(['react_render_error'])
    uninstall()
  })
})

describe('Error Boundary', () => {
  it('captura o erro, registra react_render_error e exibe o estado de erro', () => {
    expect(ErrorBoundary.getDerivedStateFromError()).toEqual({ hasError: true })

    const boundary = new ErrorBoundary({ area: 'form', children: 'conteúdo' })
    boundary.componentDidCatch(new Error('falha no render'), {
      componentStack: '\n    at ClinicalForm (http://localhost/src/ClinicalForm.tsx:10:3)\n    at App',
    })
    expect(getRecentDiagnostics()[0]).toMatchObject({
      event: 'react_render_error',
      action: 'render',
      details: { area: 'form', componentStack: 'at ClinicalForm < at App' },
    })

    boundary.state = { hasError: true }
    const html = renderToStaticMarkup(createElement('div', null, boundary.render()))
    expect(html).toContain('role="alert"')
    expect(html).toContain('Ocorreu um erro inesperado.')
    expect(html).toContain('Tentar novamente')
    expect(html).toContain('Recarregar a página')
    expect(html).not.toContain('falha no render') // detalhe técnico fica só no diagnóstico
  })

  it('sem erro, renderiza o conteúdo normalmente', () => {
    const html = renderToStaticMarkup(createElement(ErrorBoundary, { area: 'app', children: createElement('p', null, 'ok') }))
    expect(html).toBe('<p>ok</p>')
  })
})

describe('geração do PDF', () => {
  it('registra falha inesperada com fase e correlação, sem dados do formulário', async () => {
    const generateNotificationPdf = vi.fn().mockRejectedValue(new Error('cannot encode "JOÃO"'))
    const r = await generatePdfSafely(createSampleForm(), { debug: false, correlationId: 'abc123' }, async () => ({
      generateNotificationPdf,
    }))
    expect(r).toBeNull()
    const [e] = getRecentDiagnostics()
    expect(e).toMatchObject({
      event: 'pdf_generation_error',
      severity: 'error',
      action: 'generate',
      correlationId: 'abc123',
      details: { phase: 'generate', debug: false },
      message: 'cannot encode [redacted]',
    })
    expect(JSON.stringify(e)).not.toContain('JOÃO')
  })

  it('distingue falha ao carregar o módulo de geração', async () => {
    const r = await generatePdfSafely(createSampleForm(), { debug: false }, () =>
      Promise.reject(new TypeError('Failed to fetch dynamically imported module')),
    )
    expect(r).toBeNull()
    expect(getRecentDiagnostics()[0].details).toMatchObject({ phase: 'load_module' })
  })
})

describe('monitoramento (Sentry)', () => {
  it('sem DSN: não carrega o SDK e a aplicação segue normalmente', async () => {
    const load = vi.fn()
    expect(readMonitoringConfig({}).dsn).toBeUndefined()
    expect(readMonitoringConfig({ VITE_SENTRY_DSN: '   ' }).dsn).toBeUndefined()
    await expect(initMonitoring({}, load)).resolves.toBe(false)
    expect(load).not.toHaveBeenCalled()
    expect(() => logDiagnostic({ event: 'unhandled_error' })).not.toThrow()
  })

  it('falha ao carregar o SDK não propaga erro', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    await expect(initMonitoring({ dsn: 'configurado' }, () => Promise.reject(new Error('offline')))).resolves.toBe(false)
  })

  it('com DSN, inicializa o SDK com a configuração', async () => {
    const initSentry = vi.fn()
    await expect(initMonitoring({ dsn: 'configurado', environment: 'test' }, async () => ({ initSentry }))).resolves.toBe(true)
    expect(initSentry).toHaveBeenCalledWith({ dsn: 'configurado', environment: 'test' })
  })

  it('beforeSend remove usuário, extra, query string e texto livre', () => {
    const event = scrubEvent({
      type: undefined,
      user: { id: '1', email: 'x@y.com' },
      extra: { formValues: { fullName: 'FULANO' } },
      request: { url: 'https://app/?cpf=12345678909', data: '{"x":1}', cookies: { a: 'b' } },
      breadcrumbs: [
        { category: 'ui.input', message: 'FULANO' },
        { category: 'diagnostics', message: 'validation_error' },
      ],
      exception: {
        values: [
          {
            type: 'Error',
            value: 'cannot encode "FULANO" cpf 12345678909',
            stacktrace: { frames: [{ filename: 'https://app/a.js?x=1', vars: { name: 'FULANO' }, context_line: 'x' }] },
          },
        ],
      },
    })
    const s = JSON.stringify(event)
    expect(s).not.toContain('FULANO')
    expect(s).not.toContain('12345678909')
    expect(s).not.toContain('x@y.com')
    expect(event.request).toEqual({ url: 'https://app/' })
    expect(event.breadcrumbs).toEqual([{ category: 'diagnostics', message: 'validation_error' }])
    expect(event.exception?.values?.[0].stacktrace?.frames?.[0]).toEqual({ filename: 'https://app/a.js' })
  })
})
