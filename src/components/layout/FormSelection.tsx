import type { FormType } from '../../services/diagnostics/diagnostics'
import { Footer, Header } from './Header'

const FORMS: { type: FormType; title: string; description: string }[] = [
  {
    type: 'covid',
    title: 'COVID-19 / H1N1 / VSR',
    description: 'Ficha de investigação de síndrome gripal.',
  },
  {
    type: 'dengue',
    title: 'Dengue / Chikungunya',
    description: 'Ficha de investigação Dengue e Febre de Chikungunya.',
  },
]

/** Tela inicial: escolha da ficha epidemiológica. */
export function FormSelection({ onSelect }: { onSelect: (type: FormType) => void }) {
  return (
    <div className="flex min-h-screen flex-col">
      <Header subtitle="Preenchimento de fichas de investigação epidemiológica" />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10 sm:px-6">
        <h2 className="text-lg font-semibold text-slate-900">Qual ficha você quer preencher?</h2>
        <ul className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          {FORMS.map((f) => (
            <li key={f.type}>
              <button
                type="button"
                onClick={() => onSelect(f.type)}
                className="flex h-full w-full flex-col items-start gap-1 rounded-xl border border-slate-200 bg-white p-5 text-left shadow-sm transition hover:border-teal-600 hover:bg-teal-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
              >
                <span className="text-base font-semibold text-teal-900">{f.title}</span>
                <span className="text-sm text-slate-600">{f.description}</span>
              </button>
            </li>
          ))}
        </ul>
      </main>
      <Footer system="e-SUS Notifica nem o SINAN" />
    </div>
  )
}
