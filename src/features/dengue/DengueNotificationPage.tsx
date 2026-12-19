import { zodResolver } from '@hookform/resolvers/zod'
import { useCallback, useState } from 'react'
import { FormProvider, useForm } from 'react-hook-form'
import { FormWorkspace } from '../../components/layout/FormWorkspace'
import { useFormWorkflow } from '../../hooks/useFormWorkflow'
import { DENGUE_FILE_NAME, DENGUE_TEMPLATE_PATH } from '../../services/pdf/templates/dengue-2016/template'
import { downloadPdf, printPdf } from '../../utils/download'
import { ClinicalStep } from './components/ClinicalStep'
import { DengueReviewPanel } from './components/DengueReviewPanel'
import { DiseaseChangeNotice } from './components/DiseaseChangeNotice'
import { IdentificationStep } from './components/IdentificationStep'
import { ResidenceStep } from './components/ResidenceStep'
import { SeverityStep } from './components/SeverityStep'
import { createEmptyDengueForm, createSampleDengueForm } from './dengue.defaults'
import { dengueSchema, type DengueFormInput } from './dengue.schema'
import { DENGUE_SECTIONS, DENGUE_STEP_IDS, DENGUE_STEPS, validateDengueForm, validateDengueStep } from './dengue.steps'
import type { DengueForm } from './dengue.types'

const loadGenerator = () =>
  import('../../services/pdf/dengue-generator').then((m) => ({ generateNotificationPdf: m.generateDenguePdf }))

/** Ficha de investigação Dengue e Febre de Chikungunya (SINAN, SVS 14/03/2016). */
export function DengueNotificationPage({ onExit }: { onExit: () => void }) {
  const [initialValues] = useState(() => createEmptyDengueForm())
  const form = useForm<DengueFormInput>({
    resolver: zodResolver(dengueSchema),
    defaultValues: initialValues,
    mode: 'onBlur',
  })
  const { trigger, getValues, reset, watch } = form
  const [diseaseChanged, setDiseaseChanged] = useState(false)

  const flow = useFormWorkflow<DengueForm>({
    formType: 'dengue',
    form,
    stepIds: DENGUE_STEP_IDS,
    createEmpty: createEmptyDengueForm,
    validateStep: (step) => validateDengueStep({ trigger, getValues }, DENGUE_SECTIONS[step]),
    validateForm: useCallback(() => validateDengueForm({ trigger, getValues }), [trigger, getValues]),
    loadGenerator,
    templatePath: DENGUE_TEMPLATE_PATH,
  })
  const { step, setStep, result } = flow
  const values = watch() as DengueForm

  return (
    <FormProvider {...form}>
      <FormWorkspace
        flow={flow}
        subtitle="Ficha de investigação Dengue e Febre de Chikungunya · SINAN (14/03/2016)"
        system="SINAN"
        steps={DENGUE_STEPS}
        coordinatesPath="src/services/pdf/templates/dengue-2016/coordinates.ts"
        onExit={onExit}
        onFillSample={() => reset(createSampleDengueForm(), { keepDefaultValues: true })}
      >
        {diseaseChanged && <DiseaseChangeNotice disease={values.identification.disease} />}
        {step === 0 && <IdentificationStep onDiseaseChange={() => setDiseaseChanged(true)} />}
        {step === 1 && <ResidenceStep />}
        {step === 2 && <ClinicalStep />}
        {step === 3 && <SeverityStep />}
        {flow.isReview && (
          <DengueReviewPanel
            values={values}
            generating={flow.generating}
            hasResult={!!result}
            stale={flow.stale}
            warnings={result?.warnings ?? []}
            error={flow.error}
            onEditStep={setStep}
            onGenerate={flow.generate}
            onDownload={() => result && downloadPdf(result.bytes, DENGUE_FILE_NAME)}
            onPrint={() => result && printPdf(result.bytes)}
            onClear={() => {
              if (flow.clearAll()) setDiseaseChanged(false)
            }}
          />
        )}
      </FormWorkspace>
    </FormProvider>
  )
}
