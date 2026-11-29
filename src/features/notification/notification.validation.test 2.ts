import { zodResolver } from '@hookform/resolvers/zod'
import { createFormControl } from 'react-hook-form'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  configureDiagnostics,
  getRecentDiagnostics,
  resetDiagnosticsForTests,
} from '../../services/diagnostics/diagnostics'
import { createEmptyForm, createSampleForm } from './notification.defaults'
import { notificationSchema, type NotificationFormInput } from './notification.schema'
import type { NotificationForm } from './notification.types'
import { validateStep, validateWholeForm } from './notification.validation'

/** Formulário real do React Hook Form + zodResolver, sem React/DOM. */
const makeForm = (values: NotificationForm = createEmptyForm()) => {
  const form = createFormControl<NotificationFormInput>({
    resolver: zodResolver(notificationSchema),
    defaultValues: values as NotificationFormInput,
    mode: 'onBlur',
  })
  // Equivale ao que `useForm` faz ao montar: passa a ler os valores atuais (e não os padrões).
  form.control._state.mount = true
  return form
}

/** Dados sensíveis fictícios usados para garantir que nunca aparecem nos logs. */
const SECRET_NAME = 'FULANO SECRETO DA SILVA'
const SECRET_CPF = '987.654.321-00'

beforeEach(() => {
  resetDiagnosticsForTests()
  configureDiagnostics({ console: false })
})
afterEach(() => vi.restoreAllMocks())

describe('schema: campos opcionais e arrays vazios', () => {
  it('aceita o formulário totalmente vazio', () => {
    expect(notificationSchema.safeParse(createEmptyForm()).success).toBe(true)
  })

  it('aceita strings opcionais ausentes (undefined) e arrays vazios', () => {
    const f = createEmptyForm()
    f.identification.cpf = undefined
    f.identification.fullName = undefined
    f.clinical.notificationDate = undefined
    f.closure.observations = undefined
    f.clinical.symptoms = []
    f.clinical.conditions = []
    f.clinical.testTypes = []
    f.clinical.serologyTypes = []
    expect(notificationSchema.safeParse(f).success).toBe(true)
  })

  it('rejeita formatos inválidos quando o campo é preenchido', () => {
    const f = createEmptyForm()
    f.identification.cpf = '123'
    f.clinical.notificationDate = '2026-02-31'
    const r = notificationSchema.safeParse(f)
    expect(r.success).toBe(false)
    expect(r.error?.issues.map((i) => i.path.join('.'))).toEqual(
      expect.arrayContaining(['identification.cpf', 'clinical.notificationDate']),
    )
  })

  it('arrays de seleção múltipla continuam obrigatórios como ARRAY (undefined é rejeitado)', () => {
    // Documenta o comportamento atual: se o estado do formulário perder um array,
    // o schema falha com invalid_type — o diagnóstico registra `received: undefined`.
    const f = createEmptyForm() as unknown as { clinical: Record<string, unknown> }
    f.clinical.symptoms = undefined
    const r = notificationSchema.safeParse(f)
    expect(r.success).toBe(false)
    expect(r.error?.issues[0]).toMatchObject({ code: 'invalid_type', path: ['clinical', 'symptoms'] })
  })
})

describe('zodResolver + React Hook Form (regressão Zod 4)', () => {
  it('formulário vazio é válido', async () => {
    const form = makeForm()
    await expect(form.trigger()).resolves.toBe(true)
  })

  it('campo inválido devolve erro no campo em vez de lançar exceção', async () => {
    // Com @hookform/resolvers 3.x + Zod 4 o resolver lançava o ZodError e
    // trigger() rejeitava a Promise — o botão "Avançar" parecia não fazer nada.
    const form = makeForm()
    form.setValue('identification.cpf', '123')
    await expect(form.trigger('identification')).resolves.toBe(false)

    const values = createEmptyForm()
    values.identification.cpf = '123'
    const resolved = await zodResolver(notificationSchema)(values as NotificationFormInput, undefined, {
      fields: {},
      shouldUseNativeValidation: false,
    })
    expect(resolved.errors.identification?.cpf).toMatchObject({ type: 'custom', message: 'CPF deve ter 11 dígitos' })
  })
})

describe('validateStep (botão Avançar)', () => {
  it('avança quando a etapa atual é válida (campos vazios)', async () => {
    await expect(validateStep(makeForm(), 'identification')).resolves.toBe(true)
    expect(getRecentDiagnostics()).toHaveLength(0)
  })

  it('não avança quando a etapa atual é inválida e registra o diagnóstico', async () => {
    const form = makeForm()
    form.setValue('clinical.notificationDate', '2026-02-31')
    await expect(validateStep(form, 'clinical')).resolves.toBe(false)

    const [event] = getRecentDiagnostics()
    expect(event).toMatchObject({
      event: 'validation_error',
      severity: 'warning',
      action: 'next',
      step: 'clinical',
      scope: 'step',
      field: 'clinical.notificationDate',
      code: 'custom',
    })
    expect(event.issues).toEqual([{ path: 'clinical.notificationDate', code: 'custom', message: 'Data inválida' }])
  })

  it('respeita o escopo: erro em outra etapa não bloqueia a etapa atual', async () => {
    const form = makeForm()
    form.setValue('closure.closureDate', '2026-13-40')
    await expect(validateStep(form, 'identification')).resolves.toBe(true)
    expect(getRecentDiagnostics()).toHaveLength(0)
  })

  it('não registra valores digitados pelo usuário', async () => {
    const form = makeForm()
    form.setValue('identification.fullName', SECRET_NAME)
    form.setValue('identification.cpf', SECRET_CPF.slice(0, 7))
    form.setValue('identification.mobilePhone', '(11) 9876')
    await validateStep(form, 'identification')

    const serialized = JSON.stringify(getRecentDiagnostics())
    expect(serialized).toContain('identification.cpf')
    expect(serialized).not.toContain('FULANO')
    expect(serialized).not.toContain('987')
    expect(serialized).not.toContain('9876')
  })

  it('não registra valores nem no console', async () => {
    configureDiagnostics({ console: true })
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const form = makeForm()
    form.setValue('identification.fullName', SECRET_NAME)
    form.setValue('identification.cpf', '987')
    await validateStep(form, 'identification')

    expect(warn).toHaveBeenCalledTimes(1)
    const printed = JSON.stringify(warn.mock.calls)
    expect(printed).toContain('[PDF Filler] validation_error')
    expect(printed).not.toContain('FULANO')
    expect(printed).not.toContain('987')
  })

  it('registra o TIPO recebido quando um array chega como undefined', async () => {
    const form = makeForm()
    form.setValue('clinical.symptoms', undefined as never)
    await expect(validateStep(form, 'clinical')).resolves.toBe(false)
    expect(getRecentDiagnostics()[0].issues?.[0]).toMatchObject({
      path: 'clinical.symptoms',
      code: 'invalid_type',
      expected: 'array',
      received: 'undefined',
    })
  })

  it('exceção durante a validação vira navigation_error e não avança', async () => {
    const form = makeForm()
    const trigger = vi.fn().mockRejectedValue(new TypeError('falhou em "valor"'))
    await expect(validateStep({ trigger, getValues: form.getValues }, 'clinical')).resolves.toBe(false)
    expect(getRecentDiagnostics()[0]).toMatchObject({
      event: 'navigation_error',
      severity: 'error',
      action: 'next',
      step: 'clinical',
      code: 'TypeError',
      message: 'falhou em [redacted]',
    })
  })

  it('registra validation_mismatch quando o RHF diz inválido mas o schema aceita', async () => {
    const form = makeForm()
    const trigger = vi.fn().mockResolvedValue(false)
    await expect(validateStep({ trigger, getValues: form.getValues }, 'identification')).resolves.toBe(false)
    expect(getRecentDiagnostics()[0]).toMatchObject({
      event: 'validation_mismatch',
      severity: 'error',
      code: 'resolver_invalid_schema_valid',
    })
  })
})

describe('validateWholeForm (botão Gerar PDF)', () => {
  it('aceita o formulário vazio e o de exemplo', async () => {
    await expect(validateWholeForm(makeForm())).resolves.toMatchObject({ ok: true })
    await expect(validateWholeForm(makeForm(createSampleForm()))).resolves.toMatchObject({ ok: true })
    expect(getRecentDiagnostics()).toHaveLength(0)
  })

  it('registra validação GERAL e aponta a primeira etapa com erro', async () => {
    const form = makeForm(createSampleForm())
    form.setValue('clinical.notificationDate', '2026-02-31')
    form.setValue('closure.closureDate', '2026-02-31')
    const r = await validateWholeForm(form)
    expect(r).toMatchObject({ ok: false, firstInvalidStep: 1 })

    const [event] = getRecentDiagnostics()
    expect(event).toMatchObject({
      event: 'validation_error',
      action: 'generate',
      scope: 'form',
      correlationId: r.correlationId,
      details: { invalidSections: 'clinical,closure', totalIssues: 2 },
    })
    // Os dados fictícios do exemplo não podem vazar.
    expect(JSON.stringify(event)).not.toContain('JOÃO')
  })
})
