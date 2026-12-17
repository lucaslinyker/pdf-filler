import type { UseFormGetValues, UseFormTrigger } from 'react-hook-form'
import type { StepDef } from '../../components/layout/Stepper'
import type { FormStepId } from '../../services/diagnostics/diagnostics'
import { createFormValidation } from '../../services/forms/form-validation'
import { dengueSchema, type DengueFormInput } from './dengue.schema'

export const DENGUE_SECTIONS = ['identification', 'residence', 'clinical', 'severity'] as const
export type DengueSection = (typeof DENGUE_SECTIONS)[number]

export const DENGUE_STEP_IDS: readonly FormStepId[] = [...DENGUE_SECTIONS, 'review']

export const DENGUE_STEPS: StepDef[] = [
  { id: 'identification', title: 'Identificação' },
  { id: 'residence', title: 'Residência' },
  { id: 'clinical', title: 'Dados clínicos' },
  { id: 'severity', title: 'Internação e gravidade' },
  { id: 'review', title: 'Revisão e PDF' },
]

interface DengueFormAccess {
  trigger: UseFormTrigger<DengueFormInput>
  getValues: UseFormGetValues<DengueFormInput>
}

const validation = createFormValidation({ formType: 'dengue', schema: dengueSchema, sections: DENGUE_SECTIONS })

export const validateDengueStep = (form: DengueFormAccess, section: DengueSection) =>
  validation.validateStep(form, section)

export const validateDengueForm = (form: DengueFormAccess) => validation.validateWholeForm(form)
