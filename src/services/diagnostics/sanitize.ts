/**
 * Sanitização de textos técnicos antes de qualquer registro.
 *
 * Mensagens de erro de bibliotecas podem citar trechos do conteúdo processado
 * (ex.: pdf-lib: `WinAnsi cannot encode "ç"`). Por isso, todo texto livre que
 * entra no diagnóstico passa por aqui: trechos entre aspas, números longos
 * (CPF, CNS, telefone, CEP, datas) e e-mails são removidos.
 */

const MAX_MESSAGE = 300

const QUOTED = /"[^"]*"|'[^']*'|“[^”]*”|‘[^’]*’|`[^`]*`/g
const EMAIL = /[^\s@]+@[^\s@]+\.[^\s@]+/g
/** Três ou mais dígitos, com separadores comuns de máscara entre eles. */
const NUMBER_RUN = /\d(?:[\d.\-/\s()]*\d){2,}/g

export function sanitizeMessage(input: unknown): string | undefined {
  if (typeof input !== 'string' || input.length === 0) return undefined
  const clean = input
    .replace(QUOTED, '[redacted]')
    .replace(EMAIL, '[email]')
    .replace(NUMBER_RUN, '[n]')
    .replace(/\s+/g, ' ')
    .trim()
  return clean.length > MAX_MESSAGE ? `${clean.slice(0, MAX_MESSAGE)}…` : clean
}

/**
 * Mantém apenas o caminho do arquivo (sem query string/hash, que poderiam
 * carregar parâmetros) para identificar a origem de um erro global.
 */
export function sanitizeSource(input: unknown): string | undefined {
  if (typeof input !== 'string' || input.length === 0) return undefined
  try {
    const url = new URL(input)
    return `${url.origin}${url.pathname}`
  } catch {
    return input.split(/[?#]/)[0]
  }
}

/** Tipo do valor (nunca o conteúdo) — útil para detectar `undefined` inesperado. */
export function describeType(value: unknown): string {
  if (value === null) return 'null'
  if (Array.isArray(value)) return 'array'
  return typeof value
}

/** Nome técnico do erro (`TypeError`, `ZodError`…) sem expor o conteúdo. */
export function errorName(error: unknown): string {
  if (error instanceof Error) return error.name || 'Error'
  if (error && typeof error === 'object' && 'name' in error && typeof error.name === 'string') return error.name
  return describeType(error)
}

/**
 * Pilha de chamadas sanitizada: apenas as linhas de "frame" (arquivo:linha:coluna),
 * descartando a primeira linha, que repete a mensagem original.
 */
export function sanitizeStack(error: unknown, maxFrames = 8): string | undefined {
  if (!(error instanceof Error) || typeof error.stack !== 'string') return undefined
  const frames = error.stack
    .split('\n')
    .slice(1)
    .map((l) => l.trim())
    .filter((l) => l.length > 0)
    .slice(0, maxFrames)
    .map((l) => l.replace(/\?[^\s:)]*/g, ''))
  return frames.length ? frames.join('\n') : undefined
}
