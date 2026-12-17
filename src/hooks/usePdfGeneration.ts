import { useCallback, useState } from 'react'
import { reportError } from '../services/diagnostics/diagnostics'
import type { GenerationResult } from '../services/pdf/pdf-engine'

/** Importa sob demanda o módulo que gera o PDF de uma ficha. */
export type GeneratorLoader<TForm> = () => Promise<{
  generateNotificationPdf: (form: TForm, options: { debug: boolean }) => Promise<GenerationResult>
}>

/**
 * Gera o PDF registrando falhas inesperadas no diagnóstico.
 * Separa a falha ao baixar o módulo (ex.: chunk ausente após novo deploy)
 * da falha durante a geração. Nunca registra dados do paciente.
 */
export async function generatePdfSafely<TForm>(
  form: TForm,
  options: { debug: boolean; correlationId?: string },
  load: GeneratorLoader<TForm>,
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
export function usePdfGeneration<TForm>(load: GeneratorLoader<TForm>) {
  const [result, setResult] = useState<GenerationResult | null>(null)
  const [generating, setGenerating] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const generate = useCallback(async (form: TForm, debug: boolean, correlationId?: string) => {
    setGenerating(true)
    setError(null)
    try {
      const generated = await generatePdfSafely(form, { debug, correlationId }, load)
      if (!generated) {
        setError('Não foi possível gerar o PDF. Verifique se o modelo e a fonte foram carregados e tente novamente.')
        return false
      }
      setResult(generated)
      return true
    } finally {
      setGenerating(false)
    }
  }, [load])

  const reset = useCallback(() => {
    setResult(null)
    setError(null)
  }, [])

  return { result, generating, error, generate, reset }
}
