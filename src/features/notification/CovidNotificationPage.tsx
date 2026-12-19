import { zodResolver } from '@hookform/resolvers/zod'
import { useCallback } from 'react'
import { FormProvider, useForm } from 'react-hook-form'
import { FormWorkspace } from '../../components/layout/FormWorkspace'
import type { StepDef } from '../../components/layout/Stepper'
import { useFormWorkflow } from '../../hooks/useFormWorkflow'
import { DEFAULT_FILE_NAME } from '../../services/pdf/pdf-constants'
import { downloadPdf, printPdf } from '../../utils/download'
import { ClinicalForm } from './components/ClinicalForm'
import { ClosureForm } from './components/ClosureForm'
import { IdentificationForm } from './components/IdentificationForm'
import { ReviewPanel } from './components/ReviewPanel'
import { createEmptyForm, createSampleForm } from './notification.defaults'
import { notificationSchema, type NotificationFormInput } from './notification.schema'
import type { NotificationForm } from './notification.types'
import { STEP_IDS, STEP_SECTIONS, validateStep, validateWholeForm } from './notification.validation'

const STEPS: StepDef[] = [
  { id: 'identification', title: 'Identificação' },
  { id: 'clinical', title: 'Dados clínicos epidemiológicos' },
  { id: 'closure', title: 'Encerramento' },
  { id: 'review', title: 'Revisão e PDF' },
]

const loadGenerator = () => import('../../services/pdf/pdf-generator')

/** Ficha de SG suspeito de COVID-19 (e-SUS Notifica, 05/10/2020). */
export function CovidNotificationPage({ onExit }: { onExit: () => void }) {
  const form = useForm<NotificationFormInput>({
    resolver: zodResolver(notificationSchema),
    defaultValues: createEmptyForm() as NotificationFormInput,
    mode: 'onBlur',
  })
  const { trigger, getValues, reset, watch } = form

  const flow = useFormWorkflow<NotificationForm>({
    formType: 'covid',
    form,
    stepIds: STEP_IDS,
    createEmpty: createEmptyForm,
    validateStep: (step) => validateStep({ trigger, getValues }, STEP_SECTIONS[step]),
    validateForm: useCallback(() => validateWholeForm({ trigger, getValues }), [trigger, getValues]),
    loadGenerator,
  })
  const { step, setStep, result } = flow
  const currentValues = watch() as unknown as NotificationForm

  return (
    <FormProvider {...form}>
      <FormWorkspace
        flow={flow}
        subtitle="Ficha de investigação de SG suspeito de COVID-19 · e-SUS Notifica (05/10/2020)"
        system="e-SUS Notifica"
        steps={STEPS}
        coordinatesPath="src/services/pdf/templates/covid-2020/coordinates.ts"
        onExit={onExit}
        onFillSample={() => reset(createSampleForm() as NotificationFormInput, { keepDefaultValues: true })}
      >
        {step === 0 && <IdentificationForm />}
        {step === 1 && <ClinicalForm />}
        {step === 2 && <ClosureForm />}
        {flow.isReview && (
          <ReviewPanel
            values={currentValues}
            generating={flow.generating}
            hasResult={!!result}
            stale={flow.stale}
            warnings={result?.warnings ?? []}
            error={flow.error}
            onEditStep={setStep}
            onGenerate={flow.generate}
            onDownload={() => result && downloadPdf(result.bytes, DEFAULT_FILE_NAME)}
            onPrint={() => result && printPdf(result.bytes)}
            onClear={flow.clearAll}
          />
        )}
      </FormWorkspace>
    </FormProvider>
  )
}
