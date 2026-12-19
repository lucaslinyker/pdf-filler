import { RadioGroupField, SelectField, TextField } from '../../../components/form/fields'
import { FieldGrid, Section } from '../../../components/ui/Section'
import { maskCns, onlyDigits } from '../../../utils/masks'
import {
  AGE_UNIT_OPTIONS,
  DISEASE_OPTIONS,
  EDUCATION_OPTIONS,
  FIXED_TEXTS,
  PREGNANCY_OPTIONS,
  RACE_OPTIONS,
  SEX_OPTIONS,
} from '../dengue.options'
import { DiseaseField } from './DiseaseField'
import { FixedValue } from './FixedValue'

const maskAge = (value: string) => onlyDigits(value).slice(0, 3)

/** Campos 1 a 16. */
export function IdentificationStep({ onDiseaseChange }: { onDiseaseChange: () => void }) {
  return (
    <div className="space-y-5">
      <Section title="Dados gerais">
        <FieldGrid>
          <DiseaseField options={DISEASE_OPTIONS} onChange={onDiseaseChange} />
          <TextField name="identification.notificationDate" label="Data da notificação" type="date" />
          <TextField name="identification.symptomOnsetDate" label="Data dos primeiros sintomas" type="date" />
          <FixedValue label="Tipo de notificação" value="2 - Individual" />
          <FixedValue
            label="UF e município de notificação"
            value={`${FIXED_TEXTS.notificationState} · ${FIXED_TEXTS.notificationCity}`}
          />
          <FixedValue label="Unidade de saúde" value={FIXED_TEXTS.healthUnit} />
        </FieldGrid>
      </Section>

      <Section title="Notificação individual">
        <TextField name="identification.patientName" label="Nome do paciente" maxLength={120} />
        <FieldGrid cols={3}>
          <TextField name="identification.birthDate" label="Data de nascimento" type="date" />
          <TextField name="identification.age" label="(ou) Idade" mask={maskAge} inputMode="numeric" />
          <SelectField name="identification.ageUnit" label="Unidade da idade" options={AGE_UNIT_OPTIONS} />
        </FieldGrid>
        <FieldGrid>
          <RadioGroupField name="identification.sex" label="Sexo" options={SEX_OPTIONS} />
          <RadioGroupField name="identification.race" label="Raça/Cor" options={RACE_OPTIONS} columns={2} />
        </FieldGrid>
        <FieldGrid>
          <SelectField name="identification.pregnancy" label="Gestante" options={PREGNANCY_OPTIONS} />
          <SelectField name="identification.education" label="Escolaridade" options={EDUCATION_OPTIONS} />
        </FieldGrid>
        <FieldGrid>
          <TextField
            name="identification.cns"
            label="Número do Cartão SUS"
            mask={maskCns}
            inputMode="numeric"
            placeholder="000 0000 0000 0000"
          />
          <TextField name="identification.motherName" label="Nome da mãe" maxLength={120} />
        </FieldGrid>
      </Section>
    </div>
  )
}
