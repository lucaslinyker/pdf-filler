/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** DSN do Sentry. Ausente/vazio = monitoramento externo desligado. */
  readonly VITE_SENTRY_DSN?: string
  readonly VITE_SENTRY_ENVIRONMENT?: string
  readonly VITE_SENTRY_RELEASE?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
