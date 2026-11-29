import { sanitizeMessage } from './sanitize'

export interface MonitoringConfig {
  dsn?: string
  environment?: string
  release?: string
}

type Env = Partial<Record<'VITE_SENTRY_DSN' | 'VITE_SENTRY_ENVIRONMENT' | 'VITE_SENTRY_RELEASE' | 'MODE', string>>

const clean = (v: string | undefined) => (v && v.trim() ? v.trim() : undefined)

export function readMonitoringConfig(env: Env = import.meta.env as Env): MonitoringConfig {
  return {
    dsn: clean(env.VITE_SENTRY_DSN),
    environment: clean(env.VITE_SENTRY_ENVIRONMENT) ?? clean(env.MODE),
    release: clean(env.VITE_SENTRY_RELEASE),
  }
}

/**
 * Inicializa o monitoramento externo, se configurado.
 * Sem DSN não faz nada (e não carrega o SDK); uma falha ao carregar o SDK
 * nunca impede o funcionamento da aplicação.
 */
export async function initMonitoring(
  config: MonitoringConfig = readMonitoringConfig(),
  load: () => Promise<{ initSentry: typeof import('./sentry').initSentry }> = () => import('./sentry'),
): Promise<boolean> {
  if (!config.dsn) return false
  try {
    const { initSentry } = await load()
    initSentry({ ...config, dsn: config.dsn })
    return true
  } catch (e) {
    console.warn('[PDF Filler] monitoramento indisponível:', sanitizeMessage(e instanceof Error ? e.message : undefined))
    return false
  }
}
