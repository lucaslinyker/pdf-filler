import { useCallback, useState } from 'react'
import type { NotificationForm } from '../features/notification/notification.types'
import { reportError } from '../services/diagnostics/diagnostics'
import type { GenerationResult } from '../services/pdf/pdf-generator'

type GeneratorModule = Pick<typeof import('../services/pdf/pdf-generator'), 'generateNotificationPdf'>

/**
 * Gera o PDF registrando falhas inesperadas no diagnóstico.
 * Separa a falha ao baixar o módulo (ex.: chunk ausente após novo deploy)
 * da falha durante a geração. Nunca registra dados do paciente.
 */
export async function generatePdfSafely(
  form: NotificationForm,
  options: { debug: boolean; correlationId?: string },
  load: () => Promise<GeneratorModule> = () => import('../services/pdf/pdf-generator'),
): Promise<GenerationResult | null> {
  let phase: 'load_module' | 'generate' = 'load_module'
  try {
    const { generateNotificationPdf } = await load()
    phase = 'generate'
    return await generateNotificationPdf(form, { debug: options.debug })
  } catch (e) {
    reportError('pdf_generation_error', e, {
      action: 'generate',
      correlationId: options.correlationId,
      details: { phase, debug: options.debug },
    })
    return null
  }
}

/** Estado da geração do PDF. Os bytes ficam apenas em memória. */
export function usePdfGeneration() {
  const [result, setResult] = useState<GenerationResult | null>(null)
  const [generating, setGenerating] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const generate = useCallback(async (form: NotificationForm, debug: boolean, correlationId?: string) => {
    setGenerating(true)
    setError(null)
    try {
      const generated = await generatePdfSafely(form, { debug, correlationId })
      if (!generated) {
        setError('Não foi possível gerar o PDF. Verifique se o modelo e a fonte foram carregados e tente novamente.')
        return false
      }
      setResult(generated)
      return true
    } finally {
      setGenerating(false)
    }
  }, [])

  const reset = useCallback(() => {
    setResult(null)
    setError(null)
  }, [])

  return { result, generating, error, generate, reset }
}
