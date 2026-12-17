import { useEffect, useState } from 'react'
import { reportError } from '../services/diagnostics/diagnostics'
import { loadTemplateBytes } from '../services/pdf/pdf-template'

/** Carrega o PDF original (modelo em branco) para a pré-visualização inicial. */
export function useTemplateBytes(path?: string): Uint8Array | null {
  const [bytes, setBytes] = useState<Uint8Array | null>(null)
  useEffect(() => {
    let cancelled = false
    loadTemplateBytes(path)
      .then((b) => !cancelled && setBytes(new Uint8Array(b)))
      .catch((e: unknown) => {
        // A pré-visualização segue sem o modelo; apenas registra a causa.
        reportError('template_load_error', e, { action: 'load_template' })
      })
    return () => {
      cancelled = true
    }
  }, [path])
  return bytes
}
