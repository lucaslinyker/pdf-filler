import { TextField } from '../../../components/form/fields'
import { FieldGrid, Section } from '../../../components/ui/Section'
import { CLINICAL_SIGNS, PREEXISTING_CONDITIONS } from '../dengue.options'
import { AnswerGroup } from './AnswerGroup'
import { FillBlankAnswers } from './FillBlankAnswers'

/** Campos 31 a 34. */
export function ClinicalStep() {
  return (
    <div className="space-y-5">
      <Section title="Investigação">
        <FieldGrid>
          <TextField name="clinical.investigationDate" label="Data da investigação" type="date" />
          <TextField name="clinical.occupation" label="Ocupação" maxLength={80} />
        </FieldGrid>
      </Section>
      <FillBlankAnswers />
      <Section title="Sinais clínicos">
        <AnswerGroup group="clinical.signs" items={CLINICAL_SIGNS} />
      </Section>
      <Section title="Doenças pré-existentes">
        <AnswerGroup group="clinical.conditions" items={PREEXISTING_CONDITIONS} />
      </Section>
    </div>
  )
}
