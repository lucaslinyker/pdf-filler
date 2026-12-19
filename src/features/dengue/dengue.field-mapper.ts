import { toSingleLine } from '../../services/pdf/text-layout'
import { page1 as p1, page2 as p2 } from '../../services/pdf/templates/dengue-2016/coordinates'
import type { CellsFieldSpec, DrawOp, TextFieldSpec } from '../../services/pdf/types'
import { splitIsoDate } from '../../utils/dates'
import { onlyDigits } from '../../utils/masks'
import { FIXED_TEXTS } from './dengue.options'
import type { DengueForm } from './dengue.types'

/** Monta a lista de operações de uma página. Valores vazios nunca geram operação. */
const createPage = () => {
  const ops: DrawOp[] = []
  const cells = (field: string, values: string[], spec: CellsFieldSpec) => {
    if (values.some(Boolean)) ops.push({ kind: 'cells', field, values, spec, extend: false })
  }
  return {
    ops,
    cells,
    text: (field: string, value: string | undefined, spec: TextFieldSpec) => {
      const t = toSingleLine(value ?? '')
      if (t) ops.push({ kind: 'text', field, text: t, spec })
    },
    /** Código (`1`, `2`, `M`, `10`…) centralizado em um quadrado. */
    code: (field: string, value: string | undefined, spec: CellsFieldSpec) => {
      if (value) cells(field, [value], spec)
    },
    codes: <K extends string>(field: string, values: Record<K, string>, specs: Record<K, CellsFieldSpec>) => {
      for (const key of Object.keys(specs) as K[]) if (values[key]) cells(`${field}.${key}`, [values[key]], specs[key])
    },
    date: (field: string, value: string | undefined, spec: CellsFieldSpec) => {
      const parts = splitIsoDate(value)
      if (parts) cells(field, Array.from(parts.join('')), spec)
    },
  }
}

/**
 * Distribui os dígitos nas células impressas. Sobrando células, alinha à direita
 * (o DDD fica junto do número); faltando uma — celular de 11 dígitos nas 10
 * células do campo 28 —, os dois últimos dígitos dividem a última célula.
 */
export const spreadDigits = (value: string | undefined, count: number): string[] => {
  const digits = Array.from(onlyDigits(value))
  if (digits.length === 0) return []
  if (digits.length > count) return [...digits.slice(0, count - 1), digits.slice(count - 1).join('')]
  return [...Array<string>(count - digits.length).fill(''), ...digits]
}

/** Operações das páginas 1 e 2, nesta ordem. */
export const buildDengueDrawOps = (form: DengueForm): [DrawOp[], DrawOp[]] => {
  const { identification: id, residence: r, clinical: c, severity: s } = form
  const a = createPage()
  const b = createPage()

  // Textos fixos: em branco no modelo original, escritos aqui uma única vez.
  a.cells('fixed.notificationState', Array.from(FIXED_TEXTS.notificationState), p1.notificationState)
  a.text('fixed.notificationCity', FIXED_TEXTS.notificationCity, p1.notificationCity)
  a.text('fixed.healthUnit', FIXED_TEXTS.healthUnit, p1.healthUnit)
  a.cells('fixed.residenceState', Array.from(FIXED_TEXTS.residenceState), p1.residenceState)
  b.text('fixed.investigatorUnit', FIXED_TEXTS.investigatorUnit, p2.investigatorUnit)

  // ── Identificação ────────────────────────────────────────────────────────
  a.code('identification.disease', id.disease, p1.disease)
  a.date('identification.notificationDate', id.notificationDate, p1.notificationDate)
  a.date('identification.symptomOnsetDate', id.symptomOnsetDate, p1.symptomOnsetDate)
  a.text('identification.patientName', id.patientName, p1.patientName)
  a.date('identification.birthDate', id.birthDate, p1.birthDate)
  a.cells('identification.age', spreadDigits(id.age, p1.age.xs.length), p1.age)
  a.code('identification.ageUnit', id.ageUnit, p1.ageUnit)
  a.code('identification.sex', id.sex, p1.sex)
  a.code('identification.pregnancy', id.pregnancy, p1.pregnancy)
  a.code('identification.race', id.race, p1.race)
  a.code('identification.education', id.education, p1.education)
  a.cells('identification.cns', Array.from(onlyDigits(id.cns)), p1.cns)
  a.text('identification.motherName', id.motherName, p1.motherName)

  // ── Residência ───────────────────────────────────────────────────────────
  a.text('residence.city', r.city, p1.city)
  a.text('residence.neighborhood', r.neighborhood, p1.neighborhood)
  a.text('residence.street', r.street, p1.street)
  a.text('residence.number', r.number, p1.number)
  a.text('residence.complement', r.complement, p1.complement)
  a.text('residence.referencePoint', r.referencePoint, p1.referencePoint)
  a.cells('residence.zipCode', Array.from(onlyDigits(r.zipCode)), p1.zipCode)
  a.cells('residence.phone', spreadDigits(r.phone, p1.phone.xs.length), p1.phone)

  // ── Dados clínicos ───────────────────────────────────────────────────────
  a.date('clinical.investigationDate', c.investigationDate, p1.investigationDate)
  a.text('clinical.occupation', c.occupation, p1.occupation)
  a.codes('clinical.signs', c.signs, p1.signs)
  a.codes('clinical.conditions', c.conditions, p1.conditions)

  // ── Hospitalização e gravidade ───────────────────────────────────────────
  const h = s.hospitalization
  b.code('severity.hospitalization.occurred', h.occurred, p2.hospitalized)
  if (h.occurred === '1') {
    b.date('severity.hospitalization.admissionDate', h.admissionDate, p2.admissionDate)
    b.cells('severity.hospitalization.state', Array.from(h.state ?? ''), p2.hospitalState)
    b.text('severity.hospitalization.city', h.city, p2.hospitalCity)
    b.text('severity.hospitalization.hospitalName', h.hospitalName, p2.hospitalName)
    b.cells('severity.hospitalization.phone', spreadDigits(h.phone, p2.hospitalPhone.xs.length), p2.hospitalPhone)
  }
  b.codes('severity.alarmSigns', s.alarmSigns, p2.alarmSigns)
  b.codes('severity.severeDengue', s.severeDengue, p2.severeDengue)
  if (s.severeDengue.otherOrgans === '1') {
    b.text('severity.otherOrgansDescription', s.otherOrgansDescription, p2.otherOrgansDescription)
  }

  return [a.ops, b.ops]
}
