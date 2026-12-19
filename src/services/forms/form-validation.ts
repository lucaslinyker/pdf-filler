import type { z } from 'zod'
import { logDiagnostic, newCorrelationId, reportError, type FormStepId, type FormType } from '../diagnostics/diagnostics'
import { summarizeIssues } from '../diagnostics/validation'

/**
 * Validação por etapa e geral, com diagnóstico, compartilhada pelas fichas.
 * Cada ficha informa o próprio schema; nenhuma regra de campo mora aqui.
 */

/** Métodos do React Hook Form usados aqui (tipagem dos nomes fica em cada ficha). */
export interface FormAccessLike {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  trigger: (name?: any) => Promise<boolean>
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  getValues: (name?: any) => any
}

export type FormValidationResult<TData> =
  | { ok: true; data: TData; correlationId: string }
  | { ok: false; firstInvalidStep: number; correlationId: string }

interface ValidationConfig<TSchema extends z.ZodObject, TSection extends FormStepId & keyof TSchema['shape']> {
  formType: FormType
  schema: TSchema
  /** Seções do schema, na ordem das etapas. */
  sections: readonly TSection[]
}

export function createFormValidation<
  TSchema extends z.ZodObject,
  TSection extends FormStepId & keyof TSchema['shape'],
>({ formType, schema, sections }: ValidationConfig<TSchema, TSection>) {
  /**
   * Valida SOMENTE a seção da etapa atual antes de avançar.
   *
   * - Inválida → registra `validation_error` (escopo `step`) com caminho/código de cada issue.
   * - O React Hook Form disse "inválido" mas o schema da seção aceita os dados →
   *   registra `validation_mismatch` (sinal de estado inconsistente).
   * - Exceção durante a validação → registra `navigation_error` e não avança.
   */
  async function validateStep(form: FormAccessLike, section: TSection): Promise<boolean> {
    const correlationId = newCorrelationId()
    try {
      if (await form.trigger(section)) return true

      const values: unknown = form.getValues(section)
      const parsed = (schema.shape as Record<string, z.ZodType>)[section].safeParse(values)
      if (!parsed.success) {
        const issues = summarizeIssues(parsed.error.issues, { values, prefix: [section] })
        logDiagnostic({
          event: 'validation_error',
          formType,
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
          formType,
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
      reportError('navigation_error', e, { formType, action: 'next', step: section, scope: 'step', correlationId })
      return false
    }
  }

  /**
   * Validação GERAL (formulário inteiro) antes de gerar o PDF.
   * `trigger()` exibe os erros nos campos; o `safeParse` é a fonte de verdade.
   */
  async function validateWholeForm(form: FormAccessLike): Promise<FormValidationResult<z.output<TSchema>>> {
    const correlationId = newCorrelationId()

    let triggerOk: boolean | undefined
    try {
      triggerOk = await form.trigger()
    } catch (e) {
      reportError('navigation_error', e, { formType, action: 'generate', scope: 'form', correlationId })
    }

    const values: unknown = form.getValues()
    const parsed = schema.safeParse(values)
    if (!parsed.success) {
      const issues = summarizeIssues(parsed.error.issues, { values })
      const invalid = [...new Set(parsed.error.issues.map((i) => String(i.path[0])))]
      const first = sections.findIndex((s) => s === invalid[0])
      logDiagnostic({
        event: 'validation_error',
        formType,
        action: 'generate',
        scope: 'form',
        correlationId,
        code: issues[0]?.code,
        field: issues[0]?.path,
        issues,
        details: { invalidSections: invalid.join(','), totalIssues: parsed.error.issues.length },
      })
      return { ok: false, firstInvalidStep: first >= 0 ? first : 0, correlationId }
    }

    if (triggerOk === false) {
      logDiagnostic({
        event: 'validation_mismatch',
        formType,
        action: 'generate',
        scope: 'form',
        correlationId,
        code: 'resolver_invalid_schema_valid',
        message: 'trigger() retornou inválido, mas o schema aceita os dados',
      })
    }
    return { ok: true, data: parsed.data, correlationId }
  }

  return { validateStep, validateWholeForm }
}
