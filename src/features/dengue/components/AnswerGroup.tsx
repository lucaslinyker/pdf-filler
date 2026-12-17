import { useFormContext, useWatch } from 'react-hook-form'
import { ANSWER_OPTIONS } from '../dengue.options'
import type { CLINICAL_ANSWER_PATHS } from '../dengue.answers'
import type { DengueFormInput } from '../dengue.schema'

type AnswerPath = (typeof CLINICAL_ANSWER_PATHS)[number]

interface AnswerGroupProps<K extends string> {
  /** Grupo do formulário, ex.: `clinical.signs`. */
  group: string
  items: readonly { key: K; label: string }[]
}

/** Lista de itens com resposta `1 - Sim` / `2 - Não`, ambas desmarcadas até o usuário responder. */
export function AnswerGroup<K extends string>({ group, items }: AnswerGroupProps<K>) {
  return (
    <div className="divide-y divide-slate-100">
      {items.map((item) => (
        <AnswerRow key={item.key} name={`${group}.${item.key}` as AnswerPath} label={item.label} />
      ))}
    </div>
  )
}

function AnswerRow({ name, label }: { name: AnswerPath; label: string }) {
  const { control, setValue } = useFormContext<DengueFormInput>()
  const value = useWatch({ control, name })
  const set = (v: '' | '1' | '2') => setValue(name, v, { shouldDirty: true })

  return (
    <fieldset className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-2">
      <legend className="sr-only">{label}</legend>
      <span aria-hidden="true" className="min-w-0 flex-1 basis-40 text-sm text-slate-700">
        {label}
      </span>
      <div className="flex items-center gap-2">
        {value && (
          <button
            type="button"
            onClick={() => set('')}
            aria-label={`Limpar resposta: ${label}`}
            className="text-xs text-slate-500 underline hover:text-slate-800"
          >
            Limpar
          </button>
        )}
        {ANSWER_OPTIONS.map((o) => (
          <label
            key={o.value}
            className={`cursor-pointer select-none rounded-lg border px-3 py-1.5 text-sm transition focus-within:ring-2 focus-within:ring-teal-600 ${
              value === o.value
                ? 'border-teal-700 bg-teal-700 font-medium text-white'
                : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <input
              type="radio"
              name={name}
              value={o.value}
              checked={value === o.value}
              onChange={() => set(o.value)}
              className="sr-only"
            />
            {o.label}
          </label>
        ))}
      </div>
    </fieldset>
  )
}
