import { Component, type ErrorInfo, type ReactNode } from 'react'
import { reportError } from '../../services/diagnostics/diagnostics'
import { Button } from '../ui/Button'

export type BoundaryArea = 'app' | 'form' | 'preview'

interface ErrorBoundaryProps {
  area: BoundaryArea
  children: ReactNode
  /** Quando muda (ex.: troca de etapa), o boundary volta a exibir o conteúdo. */
  resetKey?: unknown
}

interface ErrorBoundaryState {
  hasError: boolean
}

/** Somente nomes de componentes (sem props/valores), limitado a poucas linhas. */
const componentStackSummary = (stack: string | null | undefined): string | undefined =>
  stack
    ?.split('\n')
    .map((l) => l.trim().replace(/\s*\(.*\)$/, ''))
    .filter(Boolean)
    .slice(0, 6)
    .join(' < ') || undefined

/**
 * Captura erros de renderização. Detalhes técnicos vão apenas para o
 * diagnóstico; o usuário vê uma mensagem amigável com opção de tentar de novo.
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true }
  }

  componentDidCatch(error: unknown, info: ErrorInfo): void {
    reportError('react_render_error', error, {
      action: 'render',
      details: { area: this.props.area, componentStack: componentStackSummary(info.componentStack) },
    })
  }

  componentDidUpdate(prev: ErrorBoundaryProps): void {
    if (this.state.hasError && prev.resetKey !== this.props.resetKey) this.setState({ hasError: false })
  }

  retry = (): void => this.setState({ hasError: false })

  render(): ReactNode {
    if (!this.state.hasError) return this.props.children
    return <ErrorFallback area={this.props.area} onRetry={this.retry} />
  }
}

export function ErrorFallback({ area, onRetry }: { area: BoundaryArea; onRetry: () => void }) {
  const reload = () => {
    if (
      area !== 'app' ||
      window.confirm('Recarregar a página apaga os dados preenchidos que ainda não foram salvos em PDF. Continuar?')
    ) {
      window.location.reload()
    }
  }
  return (
    <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
      <p className="font-semibold">Ocorreu um erro inesperado.</p>
      <p className="mt-1">
        {area === 'app'
          ? 'A aplicação não pôde ser exibida. Tente novamente; se o problema continuar, recarregue a página.'
          : 'Esta parte da tela não pôde ser exibida. Os dados já preenchidos foram mantidos.'}
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button variant="primary" onClick={onRetry}>
          Tentar novamente
        </Button>
        <Button onClick={reload}>Recarregar a página</Button>
      </div>
    </div>
  )
}
