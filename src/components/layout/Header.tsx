import { Button } from '../ui/Button'

interface HeaderProps {
  /** Ficha em preenchimento. */
  subtitle: string
  /** Volta à seleção de fichas. */
  onExit?: () => void
}

export function Header({ subtitle, onExit }: HeaderProps) {
  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <div>
          <h1 className="text-lg font-semibold text-slate-900">PDF Filler</h1>
          <p className="text-xs text-slate-500">{subtitle}</p>
        </div>
        <div className="flex items-center gap-4">
          <p className="hidden max-w-sm text-right text-xs text-slate-500 md:block">
            Os dados são processados somente neste navegador: nada é enviado, salvo ou registrado.
          </p>
          {onExit && (
            <Button className="whitespace-nowrap px-3 py-1 text-xs" onClick={onExit}>
              Trocar ficha
            </Button>
          )}
        </div>
      </div>
    </header>
  )
}

export function Footer({ system }: { system: string }) {
  return (
    <footer className="mx-auto max-w-[1600px] px-4 py-4 text-xs text-slate-500 sm:px-6">
      Ferramenta auxiliar de preenchimento e impressão. <strong>Não substitui o sistema oficial {system}.</strong>
    </footer>
  )
}
