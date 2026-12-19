import type { UseFormGetValues, UseFormTrigger } from 'react-hook-form'
import type { FormStepId } from '../../services/diagnostics/diagnostics'
import { createFormValidation, type FormValidationResult as ValidationResult } from '../../services/forms/form-validation'
import { notificationSchema, type NotificationFormInput } from './notification.schema'
import type { NotificationForm } from './notification.types'

/** Seções do schema, na ordem das etapas do formulário. */
export const STEP_SECTIONS = ['identification', 'clinical', 'closure'] as const
export type StepSection = (typeof STEP_SECTIONS)[number]

export const STEP_IDS: readonly FormStepId[] = [...STEP_SECTIONS, 'review']

export interface FormAccess {
  trigger: UseFormTrigger<NotificationFormInput>
  getValues: UseFormGetValues<NotificationFormInput>
}

export type FormValidationResult = ValidationResult<NotificationForm>

const validation = createFormValidation({ formType: 'covid', schema: notificationSchema, sections: STEP_SECTIONS })

/** Valida somente a seção da etapa atual (ver `createFormValidation`). */
export const validateStep = (form: FormAccess, section: StepSection): Promise<boolean> =>
  validation.validateStep(form, section)

/** Validação geral antes de gerar o PDF (ver `createFormValidation`). */
export const validateWholeForm = (form: FormAccess): Promise<FormValidationResult> =>
  validation.validateWholeForm(form)
