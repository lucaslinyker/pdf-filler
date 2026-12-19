import { DISEASE_OPTIONS, labelOfOption } from '../dengue.options'
import type { Disease } from '../dengue.types'

/** Aviso exibido depois que o agravo (campo 2) é trocado; nenhum dado é apagado. */
export function DiseaseChangeNotice({ disease }: { disease: Disease }) {
  return (
    <p role="status" className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
      Agravo alterado para <strong>{labelOfOption(DISEASE_OPTIONS, disease)}</strong>. Os dados foram mantidos: revise as
      respostas clínicas antes de gerar o PDF.
    </p>
  )
}
