import { useFormContext, useWatch } from 'react-hook-form'
import { GroupShell } from '../../../components/form/FieldShell'
import { SelectField, TextField } from '../../../components/form/fields'
import { FieldGrid, Section } from '../../../components/ui/Section'
import { maskPhone } from '../../../utils/masks'
import { UF_LIST } from '../../notification/notification.options'
import {
  ALARM_SIGNS,
  HOSPITALIZATION_OPTIONS,
  ORGAN_INVOLVEMENT_SIGNS,
  PLASMA_LEAKAGE_SIGNS,
  SEVERE_BLEEDING_SIGNS,
} from '../dengue.options'
import type { DengueFormInput } from '../dengue.schema'
import { AnswerGroup } from './AnswerGroup'
import { FillBlankAnswers } from './FillBlankAnswers'

/** Campos 50 a 55, 68 e 70. */
export function SeverityStep() {
  const { control, setValue } = useFormContext<DengueFormInput>()
  const occurred = useWatch({ control, name: 'severity.hospitalization.occurred' })
  const otherOrgans = useWatch({ control, name: 'severity.severeDengue.otherOrgans' })

  return (
    <div className="space-y-5">
      <Section title="Hospitalização">
        <GroupShell label="Ocorreu hospitalização?">
          <div className="flex flex-wrap gap-x-4 gap-y-1.5">
            {HOSPITALIZATION_OPTIONS.map((o) => (
              <label key={o.value} className="inline-flex cursor-pointer items-center gap-2 text-sm">
                <input
                  type="radio"
                  name="severity.hospitalization.occurred"
                  value={o.value}
                  checked={occurred === o.value}
                  onChange={() => setValue('severity.hospitalization.occurred', o.value, { shouldDirty: true })}
                  className="h-4 w-4 accent-teal-700"
                />
                {o.label}
              </label>
            ))}
          </div>
        </GroupShell>
        {/* Ocultar não apaga: os valores voltam se o usuário escolher "Sim" de novo. */}
        {occurred === '1' && (
          <FieldGrid>
            <TextField name="severity.hospitalization.admissionDate" label="Data da internação" type="date" />
            <SelectField name="severity.hospitalization.state" label="UF do hospital" options={UF_LIST} />
            <TextField name="severity.hospitalization.city" label="Município do hospital" maxLength={60} />
            <TextField name="severity.hospitalization.hospitalName" label="Nome do hospital" maxLength={80} />
            <TextField
              name="severity.hospitalization.phone"
              label="(DDD) Telefone"
              type="tel"
              mask={maskPhone}
              inputMode="tel"
              placeholder="(00) 0000-0000"
            />
          </FieldGrid>
        )}
      </Section>

      <FillBlankAnswers />

      <Section title="Dengue com sinais de alarme">
        <AnswerGroup group="severity.alarmSigns" items={ALARM_SIGNS} />
      </Section>

      <Section title="Dengue grave">
        <GroupShell label="Extravasamento grave de plasma">
          <AnswerGroup group="severity.severeDengue" items={PLASMA_LEAKAGE_SIGNS} />
        </GroupShell>
        <GroupShell label="Sangramento grave">
          <AnswerGroup group="severity.severeDengue" items={SEVERE_BLEEDING_SIGNS} />
        </GroupShell>
        <GroupShell label="Comprometimento grave de órgãos">
          <AnswerGroup group="severity.severeDengue" items={ORGAN_INVOLVEMENT_SIGNS} />
        </GroupShell>
        {otherOrgans === '1' && (
          <TextField name="severity.otherOrgansDescription" label="Outros órgãos, especificar" maxLength={60} />
        )}
      </Section>
    </div>
  )
}
