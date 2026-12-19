import { useState } from 'react'
import { useFormContext, useWatch } from 'react-hook-form'
import { Button } from '../../../components/ui/Button'
import { countBlankAnswers, fillBlankAnswersWithNo } from '../dengue.answers'
import type { DengueFormInput } from '../dengue.schema'
import type { DengueForm } from '../dengue.types'

/** Preenchimento em massa, usado nas etapas clínica e de gravidade com a mesma lógica. */
export function FillBlankAnswers() {
  const { control, getValues, setValue } = useFormContext<DengueFormInput>()
  const values = useWatch({ control }) as DengueForm
  const [filled, setFilled] = useState<number | null>(null)
  const { byField, total } = countBlankAnswers(values)

  return (
    <div className="rounded-xl border border-teal-200 bg-teal-50 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button
          variant="primary"
          disabled={total === 0}
          onClick={() => setFilled(fillBlankAnswersWithNo({ getValues, setValue }))}
        >
          Marcar respostas em branco como Não
        </Button>
        <p role="status" className="text-sm text-teal-900">
          {total > 0
            ? `${total} em branco (campo 33: ${byField[33]} · 34: ${byField[34]} · 68: ${byField[68]} · 70: ${byField[70]})`
            : filled
              ? `${filled} resposta(s) marcada(s) como Não.`
              : 'Todas as respostas foram preenchidas.'}
        </p>
      </div>
      <p className="mt-2 text-xs text-slate-600">
        Vale para os campos 33, 34, 68 e 70, nas duas etapas. Respostas já marcadas não mudam.
      </p>
    </div>
  )
}
