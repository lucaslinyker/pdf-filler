import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { PDFDocument, StandardFonts } from 'pdf-lib'
import { getDocument, OPS } from 'pdfjs-dist/legacy/build/pdf.mjs'
import { beforeAll, describe, expect, it } from 'vitest'
import { createEmptyDengueForm, createSampleDengueForm } from '../../features/dengue/dengue.defaults'
import { buildDengueDrawOps, spreadDigits } from '../../features/dengue/dengue.field-mapper'
import type { DengueForm } from '../../features/dengue/dengue.types'
import { generateDenguePdf } from './dengue-generator'
import { page1, page2 } from './templates/dengue-2016/coordinates'
import type { CellsFieldSpec } from './types'

const templateBytes = readFileSync(join(process.cwd(), 'public/templates/dengue-2016/template.pdf'))
const fontProvider = (doc: PDFDocument) => doc.embedFont(StandardFonts.Helvetica)
const generate = (form: DengueForm) => generateDenguePdf(form, { templateBytes, fontProvider })

const ops = (form: DengueForm) => buildDengueDrawOps(form).flat()
const fields = (form: DengueForm) => ops(form).map((o) => o.field)
const valueOf = (form: DengueForm, field: string) => {
  const op = ops(form).find((o) => o.field === field)
  return op?.kind === 'cells' ? op.values.join('') : op && 'text' in op ? op.text : undefined
}

interface Item { text: string; x: number; y: number; width: number }
interface Box { left: number; top: number; right: number; bottom: number }

/** Lê textos e quadrados (10–14 pt) de um PDF com pdf.js, em pontos a partir do topo. */
async function inspect(bytes: Uint8Array) {
  const doc = await getDocument({ data: new Uint8Array(bytes), verbosity: 0 }).promise
  const pages: { items: Item[]; squares: Box[] }[] = []
  for (let n = 1; n <= doc.numPages; n++) {
    const page = await doc.getPage(n)
    const height = page.view[3]
    const { items } = await page.getTextContent()
    const list = await page.getOperatorList()
    const squares: Box[] = []
    let m = [1, 0, 0, 1, 0, 0]
    const stack: number[][] = []
    list.fnArray.forEach((fn, i) => {
      const a = list.argsArray[i]
      if (fn === OPS.save) stack.push(m)
      else if (fn === OPS.restore) m = stack.pop() ?? m
      else if (fn === OPS.transform) {
        m = [
          m[0] * a[0] + m[2] * a[1], m[1] * a[0] + m[3] * a[1], m[0] * a[2] + m[2] * a[3], m[1] * a[2] + m[3] * a[3],
          m[0] * a[4] + m[2] * a[5] + m[4], m[1] * a[4] + m[3] * a[5] + m[5],
        ]
      } else if (fn === OPS.constructPath && a[0].length === 5 && list.fnArray[i + 1] === OPS.stroke) {
        const xs: number[] = []
        const ys: number[] = []
        for (let k = 0; k + 1 < a[1].length; k += 2) {
          xs.push(m[0] * a[1][k] + m[2] * a[1][k + 1] + m[4])
          ys.push(height - (m[1] * a[1][k] + m[3] * a[1][k + 1] + m[5]))
        }
        const box = { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) }
        const w = box.right - box.left
        const h = box.bottom - box.top
        if (w > 10 && w < 14 && h > 10 && h < 14) squares.push(box)
      }
    })
    pages.push({
      items: items.flatMap((i) =>
        'str' in i && i.str.trim() ? [{ text: i.str, x: i.transform[4], y: height - i.transform[5], width: i.width }] : [],
      ),
      squares,
    })
  }
  return pages
}

const keyOf = (i: Item) => `${i.text}@${i.x.toFixed(1)},${i.y.toFixed(1)}`

describe('modelo original', () => {
  it('é o arquivo do SINAN enviado, byte a byte, com duas páginas retrato', async () => {
    expect(createHash('sha256').update(templateBytes).digest('hex')).toBe(
      'aaf0972abf2003984af78798e8a70e2641a6673e1de5d330110d6dc09dbda637',
    )
    const { bytes } = await generate(createSampleDengueForm())
    const doc = await PDFDocument.load(bytes)
    expect(doc.getPages().map((p) => p.getSize())).toEqual([{ width: 595, height: 842 }, { width: 595, height: 842 }])
  })
})

describe('operações de desenho', () => {
  it('ficha nova: só textos fixos, agravo, datas e campo 50', () => {
    expect(fields(createEmptyDengueForm())).toEqual([
      'fixed.notificationState', 'fixed.notificationCity', 'fixed.healthUnit', 'fixed.residenceState',
      'identification.disease', 'identification.notificationDate', 'clinical.investigationDate',
      'fixed.investigatorUnit', 'severity.hospitalization.occurred',
    ])
  })

  it('escreve cada texto fixo uma única vez', () => {
    const f = createSampleDengueForm()
    expect(valueOf(f, 'fixed.notificationState')).toBe('SP')
    expect(valueOf(f, 'fixed.notificationCity')).toBe('Catanduva')
    expect(valueOf(f, 'fixed.healthUnit')).toBe('Hospital Padre Albino')
    expect(valueOf(f, 'fixed.residenceState')).toBe('SP')
    expect(valueOf(f, 'fixed.investigatorUnit')).toBe('Catanduva / Hospital Padre Albino')
    expect(new Set(fields(f)).size).toBe(fields(f).length)
  })

  it('respostas: 1 e 2 escrevem o código; em branco não escreve nada', () => {
    const f = createEmptyDengueForm()
    f.clinical.signs.fever = '1'
    f.severity.alarmSigns.hepatomegaly = '2'
    expect(valueOf(f, 'clinical.signs.fever')).toBe('1')
    expect(valueOf(f, 'severity.alarmSigns.hepatomegaly')).toBe('2')
    expect(fields(f).filter((n) => /signs|conditions|alarmSigns|severeDengue/.test(n))).toHaveLength(2)
  })

  it.each(['2', '9'] as const)('campo 50 = %s: não escreve nenhum dado hospitalar', (occurred) => {
    const f = createSampleDengueForm()
    f.severity.hospitalization.occurred = occurred
    expect(fields(f).filter((n) => n.startsWith('severity.hospitalization'))).toEqual(['severity.hospitalization.occurred'])
    expect(valueOf(f, 'severity.hospitalization.occurred')).toBe(occurred)
  })

  it('campo 50 = 1: escreve os dados hospitalares', () => {
    const f = createSampleDengueForm()
    expect(valueOf(f, 'severity.hospitalization.admissionDate')).toBe('03112026')
    expect(valueOf(f, 'severity.hospitalization.hospitalName')).toBe('Hospital Fictício da Conceição')
    expect(valueOf(f, 'severity.hospitalization.phone')).toBe('1733330000')
  })

  it('"outros órgãos" só é especificado com resposta Sim', () => {
    const f = createSampleDengueForm()
    expect(valueOf(f, 'severity.otherOrgansDescription')).toBe('Pâncreas (fictício)')
    f.severity.severeDengue.otherOrgans = '2'
    expect(valueOf(f, 'severity.otherOrgansDescription')).toBeUndefined()
  })

  it('distribui telefones e idade sem perder dígitos', () => {
    expect(spreadDigits('(17) 99999-0012', 10)).toEqual(['1', '7', '9', '9', '9', '9', '9', '0', '0', '12'])
    expect(spreadDigits('(17) 3333-0000', 11)).toEqual(['', '1', '7', '3', '3', '3', '3', '0', '0', '0', '0'])
    expect(spreadDigits('41', 3)).toEqual(['', '4', '1'])
    expect(spreadDigits('', 3)).toEqual([])
  })
})

describe('PDF gerado', () => {
  let template: Awaited<ReturnType<typeof inspect>>
  let filled: Awaited<ReturnType<typeof inspect>>
  let added: Item[][]

  beforeAll(async () => {
    template = await inspect(templateBytes)
    filled = await inspect((await generate(createSampleDengueForm())).bytes)
    added = filled.map((p, i) => {
      const printed = new Set(template[i].items.map(keyOf))
      return p.items.filter((item) => !printed.has(keyOf(item)))
    })
  })

  it('mantém todos os textos impressos do modelo', () => {
    template.forEach((p, i) => {
      const result = new Set(filled[i].items.map(keyOf))
      expect(p.items.filter((item) => !result.has(keyOf(item)))).toEqual([])
    })
  })

  it('cada código cai inteiro dentro do seu próprio quadrado impresso', () => {
    const check = (specs: CellsFieldSpec[], page: number) => {
      const used = new Set<Box>()
      for (const spec of specs) {
        const cx = spec.xs[0] * 595
        const cy = spec.y * 842
        const glyph = added[page].find((g) => Math.abs(g.x + g.width / 2 - cx) < 0.6 && Math.abs(g.y - cy) < 5)
        expect(glyph, `sem código em ${cx.toFixed(0)},${cy.toFixed(0)}`).toBeDefined()
        const g = glyph as Item
        const square = template[page].squares.find(
          (s) =>
            g.x > s.left && g.x + g.width < s.right && g.y < s.bottom - 1 && g.y - spec.fontSize * 0.73 > s.top + 1,
        )
        expect(square, `fora do quadrado em ${cx.toFixed(0)},${cy.toFixed(0)}`).toBeDefined()
        expect(used.has(square as Box)).toBe(false)
        used.add(square as Box)
      }
      return used.size
    }
    const { disease, ageUnit, sex, pregnancy, race, education } = page1
    expect(
      check([disease, ageUnit, sex, pregnancy, race, education, ...Object.values(page1.signs), ...Object.values(page1.conditions)], 0),
    ).toBe(27)
    expect(check([page2.hospitalized, ...Object.values(page2.alarmSigns), ...Object.values(page2.severeDengue)], 1)).toBe(25)
  })

  it('campo 7: cada dígito da data fica entre as divisórias impressas', () => {
    const digits = added[0].filter((g) => g.x > 442 && g.x < 566 && g.y > 236 && g.y < 249).sort((a, b) => a.x - b.x)
    expect(digits.map((g) => g.text).join('')).toBe('28102026')
    const edges = [442.4, 458.8, 474.4, 487.9, 502.8, 516.7, 531.5, 546.4, 566.7] // medidas no modelo
    digits.forEach((g, i) => {
      expect(g.x).toBeGreaterThan(edges[i])
      expect(g.x + g.width).toBeLessThan(edges[i + 1])
    })
  })

  it('não escreve em nenhuma região excluída', () => {
    // [página, esquerda, topo, direita, base] em pontos, medidos no modelo
    const excluded: [string, number, number, number, number, number][] = [
      ['5 IBGE', 0, 478, 194, 566, 221],
      ['6 código', 0, 339, 227, 440, 250],
      ['18 IBGE e 19', 0, 324, 377, 564, 400],
      ['21 código', 0, 478, 403, 564, 427],
      ['24', 0, 409, 428, 563, 452],
      ['25', 0, 52, 452, 210, 475],
      ['29 e 30', 0, 203, 479, 564, 502],
      ['35–49', 0, 28, 653, 570, 815],
      ['53 IBGE', 1, 482, 33, 568, 61],
      ['54 código', 1, 327, 66, 431, 94],
      ['56–67', 1, 28, 97, 570, 246],
      ['69', 1, 454, 265, 567, 325],
      ['71', 1, 52, 434, 176, 472],
      ['observações', 1, 30, 515, 566, 728],
      ['investigador: código', 1, 458, 730, 566, 762],
      ['investigador: nome, função, assinatura', 1, 52, 763, 566, 792],
    ]
    for (const [name, page, left, top, right, bottom] of excluded) {
      const inside = added[page].filter((g) => g.x + g.width > left && g.x < right && g.y > top && g.y - 6.5 < bottom)
      expect(inside, name).toEqual([])
    }
  })

  it('textos longos são ajustados ao campo, com aviso e sem dados do paciente', async () => {
    const f = createSampleDengueForm()
    f.residence.neighborhood = 'BAIRRO SEGREDO COM NOME MUITO COMPRIDO PARA O ESPAÇO DA FICHA'
    const { warnings } = await generate(f)
    expect(warnings.map((w) => w.field)).toContain('residence.neighborhood')
    expect(JSON.stringify(warnings)).not.toContain('SEGREDO')
  })
})
