import type { NotificationForm } from '../../features/notification/notification.types'
import { buildDrawOps } from './field-mapper'
import { renderTemplate, type GenerationResult } from './pdf-engine'
import type { FontProvider } from './pdf-fonts'
import { loadTemplateBytes } from './pdf-template'
import { coordinates as covid2020 } from './templates/covid-2020/coordinates'
import type { TemplateCoordinates } from './types'

export type { GenerationResult, GenerationWarning } from './pdf-engine'

export const DEFAULT_FILE_NAME = 'notificacao-covid-2020.pdf'

export interface GenerateOptions {
  /** Bytes do template; padrão: baixa `public/templates/covid-2020/template.pdf`. */
  templateBytes?: ArrayBuffer | Uint8Array
  coordinates?: TemplateCoordinates
  fontProvider?: FontProvider
  /** Desenha grade e marcadores de calibração (usar apenas em desenvolvimento). */
  debug?: boolean
}

/**
 * Gera o PDF preenchido: carrega o modelo original e SOBREPÕE textos e marcas
 * "X" nas posições mapeadas. O conteúdo impresso do modelo não é alterado.
 */
export const generateNotificationPdf = async (
  form: NotificationForm,
  options: GenerateOptions = {},
): Promise<GenerationResult> => {
  const coordinates = options.coordinates ?? covid2020
  const templateBytes = options.templateBytes ?? (await loadTemplateBytes())

  return renderTemplate({
    templateBytes,
    pages: [buildDrawOps(form, coordinates)],
    title: 'Ficha de investigação de SG suspeito de COVID-19 (preenchida)',
    fontProvider: options.fontProvider,
    debugCoordinates: options.debug ? [coordinates] : undefined,
  })
}
