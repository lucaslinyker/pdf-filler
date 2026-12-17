import type { ReactNode } from 'react'
import type { FormWorkflow } from '../../hooks/useFormWorkflow'
import { PdfPreview } from '../pdf-preview/PdfPreview'
import { Button } from '../ui/Button'
import { DevTools } from './DevTools'
import { ErrorBoundary } from './ErrorBoundary'
import { Footer, Header } from './Header'
import { Stepper, type StepDef } from './Stepper'

interface FormWorkspaceProps {
  flow: FormWorkflow
  subtitle: string
  /** Sistema oficial citado no rodapé. */
  system: string
  steps: StepDef[]
  coordinatesPath: string
  onExit: () => void
  onFillSample: () => void
  /** Conteúdo da etapa atual. */
  children: ReactNode
}

/** Tela de preenchimento comum às fichas: etapas, formulário e pré-visualização lado a lado. */
export function FormWorkspace(props: FormWorkspaceProps) {
  const { flow, steps } = props
  const { step, pane, setPane } = flow
  return (
    <div className="flex min-h-screen flex-col">
      <Header subtitle={props.subtitle} onExit={() => flow.confirmExit() && props.onExit()} />

      {/* Alternância formulário / visualização (somente telas pequenas) */}
      <div className="mx-auto mt-3 flex w-full max-w-[1600px] gap-2 px-4 lg:hidden">
        <Button className="flex-1" variant={pane === 'form' ? 'primary' : 'secondary'} onClick={() => setPane('form')}>
          Formulário
        </Button>
        <Button className="flex-1" variant={pane === 'preview' ? 'primary' : 'secondary'} onClick={() => setPane('preview')}>
          Visualizar PDF
        </Button>
      </div>

      <main className="mx-auto grid w-full max-w-[1600px] flex-1 grid-cols-1 gap-6 px-4 py-4 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className={`${pane === 'form' ? 'block' : 'hidden'} min-w-0 space-y-4 lg:block`}>
          <Stepper steps={steps} current={step} onSelect={flow.setStep} />
          {import.meta.env.DEV && (
            <DevTools
              debug={flow.debug}
              onToggleDebug={flow.setDebug}
              onFillSample={props.onFillSample}
              coordinatesPath={props.coordinatesPath}
            />
          )}

          <form onSubmit={(e) => e.preventDefault()} noValidate className="space-y-5">
            <ErrorBoundary area="form" resetKey={step}>
              {props.children}
            </ErrorBoundary>

            <div className="flex items-center justify-between border-t border-slate-200 pt-4">
              <Button onClick={flow.previous} disabled={step === 0}>
                ← Voltar
              </Button>
              {flow.isReview ? (
                <span className="text-xs text-slate-500">Use “Editar” para corrigir qualquer etapa.</span>
              ) : (
                <Button variant="primary" onClick={flow.next}>
                  {step === steps.length - 2 ? 'Revisar →' : 'Avançar →'}
                </Button>
              )}
            </div>
          </form>
        </div>

        <div className={`${pane === 'preview' ? 'block' : 'hidden'} min-w-0 lg:block`}>
          <div className="h-[calc(100vh-7rem)] min-h-[480px] lg:sticky lg:top-4">
            <ErrorBoundary area="preview" resetKey={flow.previewBytes}>
              <PdfPreview bytes={flow.previewBytes} caption={flow.caption} />
            </ErrorBoundary>
          </div>
        </div>
      </main>

      <Footer system={props.system} />
    </div>
  )
}
