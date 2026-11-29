import type { ValidationIssueSummary } from './diagnostics'
import { describeType, sanitizeMessage } from './sanitize'

const MAX_ISSUES = 25

/** Formato mínimo de uma issue do Zod (v3 ou v4) usado pelo diagnóstico. */
export interface IssueLike {
  code: string
  path: readonly PropertyKey[]
  message?: string
  expected?: unknown
}

const valueAt = (root: unknown, path: readonly PropertyKey[]): unknown => {
  let cur: unknown = root
  for (const key of path) {
    if (cur === null || typeof cur !== 'object') return undefined
    cur = (cur as Record<PropertyKey, unknown>)[key]
  }
  return cur
}

/**
 * Converte issues do Zod em metadados seguros.
 *
 * - Nunca lê `issue.input` (e não registra o objeto `ZodError`).
 * - `values` é usado APENAS para descobrir o TIPO do valor no caminho
 *   (`undefined`, `array`…), o que ajuda a investigar estados inesperados
 *   do formulário sem expor o conteúdo.
 * - `prefix` completa o caminho quando o schema validado é uma seção.
 */
export function summarizeIssues(
  issues: readonly IssueLike[],
  options: { values?: unknown; prefix?: readonly PropertyKey[] } = {},
): ValidationIssueSummary[] {
  const prefix = options.prefix ?? []
  return issues.slice(0, MAX_ISSUES).map((issue) => {
    const summary: ValidationIssueSummary = {
      path: [...prefix, ...issue.path].map(String).join('.') || '(root)',
      code: String(issue.code),
      message: sanitizeMessage(issue.message),
    }
    if (issue.code === 'invalid_type') {
      if (issue.expected !== undefined) summary.expected = String(issue.expected)
      if ('values' in options) summary.received = describeType(valueAt(options.values, issue.path))
    }
    return summary
  })
}

/** Reconhece um erro de validação (ex.: `ZodError`) lançado como exceção. */
export function isIssueError(error: unknown): error is { issues: IssueLike[] } {
  if (!error || typeof error !== 'object' || !('issues' in error)) return false
  const { issues } = error as { issues: unknown }
  return (
    Array.isArray(issues) &&
    issues.every((i) => i && typeof i === 'object' && typeof i.code === 'string' && Array.isArray(i.path))
  )
}
