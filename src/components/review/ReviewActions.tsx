import type { GenerationWarning } from '../../services/pdf/pdf-engine'
import { Button } from '../ui/Button'

export interface ReviewActionsProps {
  generating: boolean
  hasResult: boolean
  stale: boolean
  warnings: GenerationWarning[]
  error: string | null
  /** Nome legível de cada campo citado nos avisos. */
  fieldLabels: Record<string, string>
  onGenerate: () => void
  onDownload: () => void
  onPrint: () => void
  onClear: () => void
}

/** Avisos da geração e botões de gerar, baixar, imprimir e limpar. */
export function ReviewActions(props: ReviewActionsProps) {
  const truncated = props.warnings.filter((w) => w.type === 'truncated')
  const shrunk = props.warnings.filter((w) => w.type === 'shrunk')
  const name = (w: GenerationWarning) => props.fieldLabels[w.field] ?? w.field

  return (
    <>
      {props.error && (
        <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
          {props.error}
        </p>
      )}
      {truncated.length > 0 && (
        <p role="status" className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
          Texto cortado no PDF por não caber no espaço da ficha: <strong>{truncated.map(name).join(', ')}</strong>. Abrevie o
          conteúdo e gere novamente.
        </p>
      )}
      {shrunk.length > 0 && (
        <p role="status" className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700">
          Fonte reduzida para caber: {shrunk.map(name).join(', ')}.
        </p>
      )}
      {props.hasResult && props.stale && (
        <p role="status" className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
          O formulário foi alterado depois da última geração. Gere o PDF novamente.
        </p>
      )}

      <div className="flex flex-wrap gap-2">
        <Button variant="primary" onClick={props.onGenerate} disabled={props.generating}>
          {props.generating ? 'Gerando…' : props.hasResult ? 'Gerar PDF novamente' : 'Gerar PDF'}
        </Button>
        <Button onClick={props.onDownload} disabled={!props.hasResult}>
          Baixar PDF
        </Button>
        <Button onClick={props.onPrint} disabled={!props.hasResult}>
          Imprimir
        </Button>
        <Button variant="danger" onClick={props.onClear} className="ml-auto">
          Limpar e iniciar novo preenchimento
        </Button>
      </div>
    </>
  )
}
