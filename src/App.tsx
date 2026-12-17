import { useEffect, useState } from 'react'
import { FormSelection } from './components/layout/FormSelection'
import { DengueNotificationPage } from './features/dengue/DengueNotificationPage'
import { CovidNotificationPage } from './features/notification/CovidNotificationPage'
import { setDiagnosticsContext, type FormType } from './services/diagnostics/diagnostics'

/**
 * Escolhe a ficha. Cada página tem o próprio formulário: sair dela desmonta o
 * componente e descarta os dados (a própria página pede confirmação antes).
 */
export default function App() {
  const [formType, setFormType] = useState<FormType | null>(null)

  useEffect(() => {
    if (!formType) setDiagnosticsContext({})
    window.scrollTo(0, 0)
  }, [formType])

  const exit = () => setFormType(null)
  if (formType === 'covid') return <CovidNotificationPage onExit={exit} />
  if (formType === 'dengue') return <DengueNotificationPage onExit={exit} />
  return <FormSelection onSelect={setFormType} />
}
