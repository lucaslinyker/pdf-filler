import type { UseFormGetValues, UseFormTrigger } from 'react-hook-form'
import {
  logDiagnostic,
  newCorrelationId,
  reportError,
  type FormStepId,
} from '../../services/diagnostics/diagnostics'
import { summarizeIssues } from '../../services/diagnostics/validation'
import { notificationSchema, type NotificationFormInput } from './notification.schema'
import type { NotificationForm } from './notification.types'

/** Seções do schema, na ordem das etapas do formulário. */
export const STEP_SECTIONS = ['identification', 'clinical', 'closure'] as const
export type StepSection = (typeof STEP_SECTIONS)[number]

export const STEP_IDS: readonly FormStepId[] = [...STEP_SECTIONS, 'review']

export interface FormAccess {
  trigger: UseFormTrigger<NotificationFormInput>
  getValues: UseFormGetValues<NotificationFormInput>
}

/**
 * Valida SOMENTE a seção da etapa atual antes de avançar.
 *
 * - Inválida → registra `validation_error` (escopo `step`) com caminho/código de cada issue.
 * - O React Hook Form disse "inválido" mas o schema da seção aceita os dados →
 *   registra `validation_mismatch` (sinal de estado inconsistente, como na falha relatada).
 * - Exceção durante a validação → registra `navigation_error` e não avança.
 */
export async function validateStep(form: FormAccess, section: StepSection): Promise<boolean> {
  const correlationId = newCorrelationId()
  try {
    if (await form.trigger(section)) return true

    const values = form.getValues(section)
    const parsed = notificationSchema.shape[section].safeParse(values)
    if (!parsed.success) {
      const issues = summarizeIssues(parsed.error.issues, { values, prefix: [section] })
      logDiagnostic({
        event: 'validation_error',
        action: 'next',
        step: section,
        scope: 'step',
        correlationId,
        code: issues[0]?.code,
        field: issues[0]?.path,
        issues,
      })
    } else {
      logDiagnostic({
        event: 'validation_mismatch',
        action: 'next',
        step: section,
        scope: 'step',
        correlationId,
        code: 'resolver_invalid_schema_valid',
        message: 'trigger() retornou inválido, mas o schema da etapa aceita os dados',
      })
    }
    return false
  } catch (e) {
    reportError('navigation_error', e, { action: 'next', step: section, scope: 'step', correlationId })
    return false
  }
}

export type FormValidationResult =
  | { ok: true; data: NotificationForm; correlationId: string }
  | { ok: false; firstInvalidStep: number; correlationId: string }

/**
 * Validação GERAL (formulário inteiro) antes de gerar o PDF.
 * `trigger()` exibe os erros nos campos; o `safeParse` é a fonte de verdade.
 */
export async function validateWholeForm(form: FormAccess): Promise<FormValidationResult> {
  const correlationId = newCorrelationId()

  let triggerOk: boolean | undefined
  try {
    triggerOk = await form.trigger()
  } catch (e) {
    reportError('navigation_error', e, { action: 'generate', scope: 'form', correlationId })
  }

  const values = form.getValues()
  const parsed = notificationSchema.safeParse(values)
  if (!parsed.success) {
    const issues = summarizeIssues(parsed.error.issues, { values })
    const sections = [...new Set(parsed.error.issues.map((i) => String(i.path[0])))]
    const first = STEP_SECTIONS.findIndex((s) => s === sections[0])
    logDiagnostic({
      event: 'validation_error',
      action: 'generate',
      scope: 'form',
      correlationId,
      code: issues[0]?.code,
      field: issues[0]?.path,
      issues,
      details: { invalidSections: sections.join(','), totalIssues: parsed.error.issues.length },
    })
    return { ok: false, firstInvalidStep: first >= 0 ? first : 0, correlationId }
  }

  if (triggerOk === false) {
    logDiagnostic({
      event: 'validation_mismatch',
      action: 'generate',
      scope: 'form',
      correlationId,
      code: 'resolver_invalid_schema_valid',
      message: 'trigger() retornou inválido, mas o schema aceita os dados',
    })
  }
  return { ok: true, data: parsed.data, correlationId }
}
