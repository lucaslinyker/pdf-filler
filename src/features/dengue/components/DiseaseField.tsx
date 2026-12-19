import { useFormContext, useWatch } from 'react-hook-form'
import { GroupShell } from '../../../components/form/FieldShell'
import type { DISEASE_OPTIONS } from '../dengue.options'
import type { DengueFormInput } from '../dengue.schema'

/** Campo 2. Sem opção "Limpar": o agravo nunca fica sem seleção. */
export function DiseaseField({ options, onChange }: { options: typeof DISEASE_OPTIONS; onChange: () => void }) {
  const { control, setValue } = useFormContext<DengueFormInput>()
  const value = useWatch({ control, name: 'identification.disease' })
  return (
    <GroupShell label="Agravo/doença">
      <div className="flex flex-wrap gap-x-4 gap-y-1.5">
        {options.map((o) => (
          <label key={o.value} className="inline-flex cursor-pointer items-center gap-2 text-sm">
            <input
              type="radio"
              name="identification.disease"
              value={o.value}
              checked={value === o.value}
              onChange={() => {
                setValue('identification.disease', o.value, { shouldDirty: true })
                onChange()
              }}
              className="h-4 w-4 accent-teal-700"
            />
            {o.label}
          </label>
        ))}
      </div>
    </GroupShell>
  )
}
