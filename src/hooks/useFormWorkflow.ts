import { useCallback, useEffect, useState } from 'react'
import type { UseFormReturn } from 'react-hook-form'
import { setDiagnosticsContext, type FormStepId, type FormType } from '../services/diagnostics/diagnostics'
import type { FormValidationResult } from '../services/forms/form-validation'
import { usePdfGeneration, type GeneratorLoader } from './usePdfGeneration'
import { useTemplateBytes } from './useTemplateBytes'

interface FormWorkflowOptions<TData> {
  formType: FormType
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  form: UseFormReturn<any, any, any>
  /** Etapas em ordem; a última é sempre a revisão. Deve ser uma constante de módulo. */
  stepIds: readonly FormStepId[]
  createEmpty: () => object
  /** Valida a etapa de índice `step`. */
  validateStep: (step: number) => Promise<boolean>
  validateForm: () => Promise<FormValidationResult<TData>>
  /** Carrega o gerador sob demanda. Deve ser uma constante de módulo. */
  loadGenerator: GeneratorLoader<TData>
  /** Modelo exibido antes da primeira geração. */
  templatePath?: string
}

/**
 * Fluxo comum das fichas: etapas, geração/pré-visualização do PDF, aviso de
 * desatualizado e proteção contra perda de dados. Não conhece nenhum campo.
 */
export function useFormWorkflow<TData>(options: FormWorkflowOptions<TData>) {
  const { formType, form, stepIds, createEmpty, validateStep, validateForm, loadGenerator, templatePath } = options
  const { reset, watch, formState } = form
  const { isDirty } = formState
  const review = stepIds.length - 1

  const [step, setStep] = useState(0)
  const [pane, setPane] = useState<'form' | 'preview'>('form')
  const [stale, setStale] = useState(false)
  const [debug, setDebug] = useState(false)
  const { result, generating, error, generate, reset: resetResult } = usePdfGeneration(loadGenerator)
  const templateBytes = useTemplateBytes(templatePath)

  // Ficha e etapa atuais anexadas a todos os eventos de diagnóstico (inclusive erros globais).
  useEffect(() => {
    setDiagnosticsContext({ formType, step: stepIds[step] })
  }, [formType, stepIds, step])

  // O PDF gerado fica desatualizado assim que qualquer campo muda.
  useEffect(() => {
    const sub = watch(() => setStale(true))
    return () => sub.unsubscribe()
  }, [watch])

  // Evita perder o preenchimento (que não é salvo em lugar nenhum) por engano.
  useEffect(() => {
    if (!isDirty) return
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault()
      e.returnValue = ''
    }
    window.addEventListener('beforeunload', handler)
    return () => window.removeEventListener('beforeunload', handler)
  }, [isDirty])

  const runGenerate = useCallback(
    async (withDebug: boolean) => {
      // Validação geral: exibe os erros nos campos e registra o diagnóstico.
      const validation = await validateForm()
      if (!validation.ok) {
        // Leva o usuário à primeira etapa que contém erro.
        setStep(validation.firstInvalidStep)
        return
      }
      if (await generate(validation.data, withDebug, validation.correlationId)) {
        setStale(false)
        setPane('preview')
      }
    },
    [validateForm, generate],
  )

  // Em desenvolvimento, alternar a calibração atualiza o PDF já gerado.
  useEffect(() => {
    if (import.meta.env.DEV && result) void runGenerate(debug)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debug])

  const next = async () => {
    // Valida apenas a seção da etapa atual; falhas são registradas no diagnóstico.
    if (step < review && (await validateStep(step))) setStep(step + 1)
  }

  /** Devolve `false` se o usuário desistir. */
  const clearAll = (): boolean => {
    if (!window.confirm('Limpar todos os dados e iniciar um novo preenchimento?')) return false
    reset(createEmpty())
    resetResult()
    setStale(false)
    setStep(0)
    setPane('form')
    return true
  }

  const confirmExit = (): boolean =>
    !isDirty || window.confirm('Voltar à seleção de fichas apaga os dados preenchidos nesta ficha. Continuar?')

  return {
    step,
    setStep,
    isReview: step === review,
    previous: () => setStep(Math.max(0, step - 1)),
    next: () => void next(),
    pane,
    setPane,
    debug,
    setDebug,
    stale,
    result,
    generating,
    error,
    generate: () => void runGenerate(import.meta.env.DEV && debug),
    clearAll,
    confirmExit,
    previewBytes: result?.bytes ?? templateBytes,
    caption: result
      ? stale
        ? 'PDF gerado — desatualizado em relação ao formulário'
        : 'PDF preenchido'
      : 'Modelo original (em branco)',
  }
}

export type FormWorkflow = ReturnType<typeof useFormWorkflow>
