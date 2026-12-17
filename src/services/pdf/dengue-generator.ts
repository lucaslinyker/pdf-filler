import { buildDengueDrawOps } from '../../features/dengue/dengue.field-mapper'
import type { DengueForm } from '../../features/dengue/dengue.types'
import { renderTemplate, type GenerationResult } from './pdf-engine'
import type { FontProvider } from './pdf-fonts'
import { loadTemplateBytes } from './pdf-template'
import { page1, page2 } from './templates/dengue-2016/coordinates'
import { DENGUE_TEMPLATE_PATH } from './templates/dengue-2016/template'

export interface DengueGenerateOptions {
  templateBytes?: ArrayBuffer | Uint8Array
  fontProvider?: FontProvider
  /** Grade e marcadores de calibração (somente desenvolvimento). */
  debug?: boolean
}

/** Preenche as duas páginas da ficha de Dengue/Chikungunya sobre o modelo original. */
export const generateDenguePdf = async (
  form: DengueForm,
  options: DengueGenerateOptions = {},
): Promise<GenerationResult> =>
  renderTemplate({
    templateBytes: options.templateBytes ?? (await loadTemplateBytes(DENGUE_TEMPLATE_PATH)),
    pages: buildDengueDrawOps(form),
    title: 'Ficha de investigação Dengue e Febre de Chikungunya (preenchida)',
    fontProvider: options.fontProvider,
    debugCoordinates: options.debug ? [page1, page2] : undefined,
  })
