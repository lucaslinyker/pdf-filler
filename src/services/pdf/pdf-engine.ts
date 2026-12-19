import { PDFDocument, rgb, type PDFFont, type PDFPage } from 'pdf-lib'
import { baselineFromCenter, toPdfPoint, toPoints, type MediaBox } from './coordinate-utils'
import { drawDebugOverlay } from './debug-overlay'
import { embedDefaultFont, type FontProvider } from './pdf-fonts'
import { fitMultiline, fitSingleLine, measureWith, replaceUnsupported, type Measure } from './text-layout'
import type { DrawOp } from './types'

/**
 * Motor genérico de preenchimento, compartilhado por todas as fichas: recebe um
 * modelo e as operações de desenho de cada página. Não conhece nenhum formulário.
 */

const INK = rgb(0.05, 0.05, 0.35) // azul-escuro: distingue o preenchimento do impresso

export interface GenerationWarning {
  field: string
  type: 'shrunk' | 'truncated'
}

export interface GenerationResult {
  bytes: Uint8Array
  /** Campos cujo texto precisou ser reduzido ou cortado (nunca contém dados do paciente). */
  warnings: GenerationWarning[]
}

const mediaBoxOf = (page: PDFPage): MediaBox => {
  const { x, y, width, height } = page.getMediaBox()
  return { x, y, width, height }
}

/** Largura do passo entre células (usada para prolongar o CNS além da 14ª célula). */
const cellPitch = (xs: number[]): number =>
  xs.length > 1 ? (xs[xs.length - 1] - xs[0]) / (xs.length - 1) : 0

const drawX = (page: PDFPage, cx: number, cy: number) => {
  const h = 3.3 // meia-diagonal: o X fica dentro da caixa (≈ 15 × 8,8 pt)
  const opts = { color: INK, thickness: 1.1 }
  page.drawLine({ start: { x: cx - h, y: cy - h }, end: { x: cx + h, y: cy + h }, ...opts })
  page.drawLine({ start: { x: cx - h, y: cy + h }, end: { x: cx + h, y: cy - h }, ...opts })
}

interface RenderContext {
  page: PDFPage
  font: PDFFont
  box: MediaBox
  measure: Measure
  size: { width: number; height: number }
  warnings: GenerationWarning[]
  clean: (value: string) => string
}

const renderOp = (op: DrawOp, ctx: RenderContext): void => {
  const { page, font, box, measure, size, warnings, clean } = ctx
  switch (op.kind) {
    case 'check': {
      const p = toPdfPoint(op.point.x, op.point.y, box)
      drawX(page, p.x, p.y)
      return
    }
    case 'text': {
      const { spec } = op
      const fit = fitSingleLine(measure, clean(op.text), spec.fontSize, toPoints(spec.maxWidth, size, 'x'))
      if (fit.shrunk) warnings.push({ field: op.field, type: 'shrunk' })
      if (fit.truncated) warnings.push({ field: op.field, type: 'truncated' })
      const p = toPdfPoint(spec.x, spec.y, box)
      page.drawText(fit.text, {
        x: p.x,
        y: baselineFromCenter(p.y, fit.fontSize),
        size: fit.fontSize,
        font,
        color: INK,
      })
      return
    }
    case 'cells': {
      const { spec } = op
      const pitch = cellPitch(spec.xs)
      op.values.forEach((value, idx) => {
        const text = clean(value)
        const nx = idx < spec.xs.length ? spec.xs[idx] : spec.xs[spec.xs.length - 1] + pitch * (idx - spec.xs.length + 1)
        const p = toPdfPoint(nx, spec.y, box)
        const w = font.widthOfTextAtSize(text, spec.fontSize)
        page.drawText(text, {
          x: p.x - w / 2, // centralizado na célula
          y: baselineFromCenter(p.y, spec.fontSize),
          size: spec.fontSize,
          font,
          color: INK,
        })
      })
      return
    }
    case 'multiline': {
      const { spec } = op
      const fit = fitMultiline(
        measure,
        clean(op.text),
        spec.fontSize,
        toPoints(spec.maxWidth, size, 'x'),
        spec.maxLines,
      )
      if (fit.shrunk) warnings.push({ field: op.field, type: 'shrunk' })
      if (fit.truncated) warnings.push({ field: op.field, type: 'truncated' })
      const x = toPdfPoint(spec.x, 0, box).x
      fit.lines.forEach((line, idx) => {
        const y = toPdfPoint(0, spec.firstBaseline + idx * spec.lineGap, box).y
        page.drawText(line, { x, y, size: fit.fontSize, font, color: INK })
      })
      return
    }
  }
}

export interface RenderTemplateInput {
  templateBytes: ArrayBuffer | Uint8Array
  /** Operações por página, na ordem das páginas do modelo. */
  pages: DrawOp[][]
  title: string
  fontProvider?: FontProvider
  /** Mapas de coordenadas por página; quando presentes, desenha a camada de calibração. */
  debugCoordinates?: object[]
}

/** Carrega o modelo original e SOBREPÕE as operações; o conteúdo impresso não é alterado. */
export const renderTemplate = async (input: RenderTemplateInput): Promise<GenerationResult> => {
  const doc = await PDFDocument.load(input.templateBytes)
  const font = await (input.fontProvider ?? embedDefaultFont)(doc)
  const supported = new Set(font.getCharacterSet())
  const clean = (value: string) => replaceUnsupported(value, (cp) => supported.has(cp))
  const warnings: GenerationWarning[] = []

  input.pages.forEach((ops, index) => {
    const page = doc.getPage(index)
    const box = mediaBoxOf(page)
    const ctx: RenderContext = {
      page,
      font,
      box,
      measure: measureWith(font),
      size: { width: box.width, height: box.height },
      warnings,
      clean,
    }
    for (const op of ops) renderOp(op, ctx)
    const coordinates = input.debugCoordinates?.[index]
    if (coordinates) drawDebugOverlay(page, font, box, coordinates)
  })

  doc.setTitle(input.title)
  doc.setCreator('PDF Filler')
  doc.setProducer('PDF Filler (pdf-lib)')

  return { bytes: await doc.save(), warnings }
}
