import { zodResolver } from '@hookform/resolvers/zod'
import { createElement, type ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createFormControl, FormProvider, useForm } from 'react-hook-form'
import { beforeEach, describe, expect, it } from 'vitest'
import { configureDiagnostics, getRecentDiagnostics, resetDiagnosticsForTests } from '../../services/diagnostics/diagnostics'
import { todayIso } from '../../utils/dates'
import { DengueReviewPanel } from './components/DengueReviewPanel'
import { DiseaseChangeNotice } from './components/DiseaseChangeNotice'
import { IdentificationStep } from './components/IdentificationStep'
import { ResidenceStep } from './components/ResidenceStep'
import { ClinicalStep } from './components/ClinicalStep'
import { SeverityStep } from './components/SeverityStep'
import { CLINICAL_ANSWER_PATHS, countBlankAnswers, fillBlankAnswersWithNo } from './dengue.answers'
import { createEmptyDengueForm, createSampleDengueForm } from './dengue.defaults'
import { dengueSchema, type DengueFormInput } from './dengue.schema'
import { validateDengueForm, validateDengueStep } from './dengue.steps'
import type { DengueForm } from './dengue.types'

/** Formulário real do React Hook Form, sem DOM (ver notification.validation.test.ts). */
const makeForm = (values: DengueForm = createEmptyDengueForm()) => {
  const form = createFormControl<DengueFormInput>({ resolver: zodResolver(dengueSchema), defaultValues: values })
  form.control._state.mount = true
  return form
}

const render = (node: ReactNode, values: DengueForm = createEmptyDengueForm()) => {
  const Host = () => {
    const form = useForm<DengueFormInput>({ defaultValues: values })
    return createElement(FormProvider<DengueFormInput>, { ...form, children: node })
  }
  return renderToStaticMarkup(createElement(Host))
}

const noop = () => undefined
const review = (values: DengueForm) =>
  renderToStaticMarkup(
    createElement(DengueReviewPanel, {
      values, generating: false, hasResult: false, stale: false, warnings: [], error: null,
      onEditStep: noop, onGenerate: noop, onDownload: noop, onPrint: noop, onClear: noop,
    }),
  )

beforeEach(() => {
  resetDiagnosticsForTests()
  configureDiagnostics({ console: false })
})

describe('valores padrão', () => {
  it('começa como Dengue, sem hospitalização e com as datas 3 e 31 de hoje', () => {
    const f = createEmptyDengueForm(new Date(2026, 0, 5, 23, 30)) // 23h30 locais: não pode virar dia 6
    expect(f.identification.disease).toBe('1')
    expect(f.identification.notificationDate).toBe('2026-01-05')
    expect(f.clinical.investigationDate).toBe('2026-01-05')
    expect(f.severity.hospitalization.occurred).toBe('2')
    expect(createEmptyDengueForm().identification.notificationDate).toBe(todayIso())
  })

  it('campo 7 (primeiros sintomas) começa vazio, é opcional e aparece na tela e na revisão', () => {
    expect(createEmptyDengueForm().identification.symptomOnsetDate).toBe('')
    const html = render(createElement(IdentificationStep, { onDiseaseChange: noop }))
    expect(html).toContain('Data dos primeiros sintomas')
    expect(html).toMatch(/<input id="identification-symptomOnsetDate"[^>]*value=""/)
    expect(review(createEmptyDengueForm())).not.toContain('Data dos primeiros sintomas')
    expect(review(createSampleDengueForm())).toContain('28/10/2026')
  })

  it('respostas 33 (14), 34 (7), 68 (9) e 70 (15) começam em branco', () => {
    expect(countBlankAnswers(createEmptyDengueForm())).toEqual({ byField: { 33: 14, 34: 7, 68: 9, 70: 15 }, total: 45 })
  })

  it('campos excluídos (69, 71 e demais) não existem no formulário', () => {
    const f = createEmptyDengueForm()
    expect(Object.keys(f)).toEqual(['identification', 'residence', 'clinical', 'severity'])
    expect(Object.keys(f.identification)).toEqual([
      'disease', 'notificationDate', 'symptomOnsetDate', 'patientName', 'birthDate', 'age', 'ageUnit', 'sex', 'pregnancy', 'race',
      'education', 'cns', 'motherName',
    ])
    expect(Object.keys(f.residence)).toEqual([
      'city', 'neighborhood', 'street', 'number', 'complement', 'referencePoint', 'zipCode', 'phone',
    ])
    expect(Object.keys(f.clinical)).toEqual(['investigationDate', 'occupation', 'signs', 'conditions'])
    expect(Object.keys(f.severity)).toEqual(['hospitalization', 'alarmSigns', 'severeDengue', 'otherOrgansDescription'])
  })
})

describe('schema', () => {
  const parse = (change: (f: DengueForm) => void) => {
    const f = createEmptyDengueForm()
    change(f)
    return dengueSchema.safeParse(f)
  }

  it('aceita a ficha nova, a de exemplo e datas apagadas', () => {
    expect(parse(noop).success).toBe(true)
    expect(dengueSchema.safeParse(createSampleDengueForm()).success).toBe(true)
    expect(parse((f) => { f.identification.notificationDate = ''; f.clinical.investigationDate = '' }).success).toBe(true)
  })

  it('rejeita códigos fora da ficha, datas e formatos inválidos', () => {
    expect(parse((f) => { f.identification.disease = '3' as never }).success).toBe(false)
    expect(parse((f) => { f.identification.disease = '' as never }).success).toBe(false)
    expect(parse((f) => { f.clinical.signs.fever = '9' as never }).success).toBe(false)
    expect(parse((f) => { f.severity.hospitalization.occurred = '3' as never }).success).toBe(false)
    expect(parse((f) => { f.identification.race = '8' }).success).toBe(false)
    expect(parse((f) => { f.identification.symptomOnsetDate = '2026-02-31' }).success).toBe(false)
    expect(parse((f) => { f.identification.birthDate = '2026-02-31' }).success).toBe(false)
    expect(parse((f) => { f.identification.birthDate = '2999-01-01' }).success).toBe(false)
    expect(parse((f) => { f.residence.zipCode = '123' }).success).toBe(false)
    expect(parse((f) => { f.residence.phone = '1234' }).success).toBe(false)
  })

  it('valida os campos hospitalares somente quando o campo 50 é "1"', () => {
    const withPhone = (occurred: '1' | '2' | '9') =>
      parse((f) => Object.assign(f.severity.hospitalization, { occurred, phone: '123', admissionDate: 'x' }))
    expect(withPhone('1').error?.issues.map((i) => i.path.join('.'))).toEqual([
      'severity.hospitalization.admissionDate',
      'severity.hospitalization.phone',
    ])
    expect(withPhone('2').success).toBe(true)
    expect(withPhone('9').success).toBe(true)
    expect(parse((f) => { f.severity.hospitalization.occurred = '1' }).success).toBe(true) // nada obrigatório
  })
})

describe('marcar respostas em branco como Não', () => {
  it('preenche só as vazias dos campos 33, 34, 68 e 70 e preserva o resto', () => {
    const initial = createSampleDengueForm()
    initial.clinical.signs = { ...createEmptyDengueForm().clinical.signs, fever: '1', headache: '2' }
    initial.clinical.conditions.diabetes = ''
    initial.severity.alarmSigns.hepatomegaly = ''
    initial.severity.severeDengue.melena = ''
    const form = makeForm(structuredClone(initial))

    expect(fillBlankAnswersWithNo(form)).toBe(12 + 3)

    const expected = structuredClone(initial)
    for (const k of Object.keys(expected.clinical.signs) as (keyof typeof expected.clinical.signs)[]) {
      expected.clinical.signs[k] ||= '2'
    }
    expected.clinical.conditions.diabetes = '2'
    expected.severity.alarmSigns.hepatomegaly = '2'
    expected.severity.severeDengue.melena = '2'
    expect(form.getValues()).toEqual(expected)
    expect(form.getValues('clinical.signs.fever')).toBe('1')
    expect(fillBlankAnswersWithNo(form)).toBe(0)
  })

  it('cobre as 45 respostas, sem repetição, e aparece nas duas etapas', () => {
    expect(new Set(CLINICAL_ANSWER_PATHS).size).toBe(45)
    for (const step of [ClinicalStep, SeverityStep]) {
      expect(render(createElement(step))).toContain('Marcar respostas em branco como Não')
    }
  })
})

describe('interface', () => {
  const withOccurred = (occurred: '1' | '2' | '9') => {
    const f = createSampleDengueForm()
    f.severity.hospitalization.occurred = occurred
    return f
  }

  it('mostra os campos hospitalares somente com "1 - Sim"', () => {
    expect(render(createElement(SeverityStep))).not.toContain('Nome do hospital')
    expect(render(createElement(SeverityStep), withOccurred('9'))).not.toContain('Nome do hospital')
    const html = render(createElement(SeverityStep), withOccurred('1'))
    for (const label of ['Data da internação', 'UF do hospital', 'Município do hospital', 'Nome do hospital']) {
      expect(html).toContain(label)
    }
  })

  it('alternar a hospitalização preserva os dados no estado', () => {
    const form = makeForm(createSampleDengueForm())
    const { occurred: _, ...before } = form.getValues('severity.hospitalization')
    form.setValue('severity.hospitalization.occurred', '2')
    form.setValue('severity.hospitalization.occurred', '1')
    expect(form.getValues('severity.hospitalization')).toEqual({ occurred: '1', ...before })
  })

  it('trocar o agravo mantém todos os outros dados e o aviso cita a nova doença', () => {
    const form = makeForm(createSampleDengueForm())
    const before = structuredClone(form.getValues())
    form.setValue('identification.disease', '2')
    before.identification.disease = '2'
    expect(form.getValues()).toEqual(before)
    const html = renderToStaticMarkup(createElement(DiseaseChangeNotice, { disease: '2' }))
    expect(html).toContain('2 - Chikungunya')
    expect(html).toContain('revise')
  })

  it('não oferece nenhum dos campos excluídos', () => {
    const html = [
      createElement(IdentificationStep, { onDiseaseChange: noop }),
      createElement(ResidenceStep), createElement(ClinicalStep), createElement(SeverityStep),
    ].map((n) => render(n, withOccurred('1'))).join('') + review(createSampleDengueForm())
    for (const excluded of [
      'Tipo de notificação', 'IBGE', 'Distrito', 'Geo campo', 'Zona', 'Sorologia', 'PRNT', 'NS1', 'RT-PCR', 'Sorotipo',
      'autóctone', 'Classificação', 'Evolução', 'Óbito', 'Encerramento', 'Data de início', 'Código',
    ]) {
      expect(html.toLowerCase()).not.toContain(excluded.toLowerCase())
    }
  })

  it('a revisão sinaliza respostas em branco sem convertê-las em Não', () => {
    const html = review(createEmptyDengueForm())
    expect(html).toContain('45 resposta(s) clínica(s) em branco')
    expect(html).toContain('Sem resposta')
    expect(html).not.toContain('>2 - Não</dt>')
    expect(review(createSampleDengueForm())).not.toContain('em branco</strong>')
  })

  it('a revisão omite os dados hospitalares quando o campo 50 não é "1"', () => {
    expect(review(withOccurred('1'))).toContain('Hospital Fictício')
    expect(review(withOccurred('2'))).not.toContain('Hospital Fictício')
  })
})

describe('validação com diagnóstico', () => {
  it('avança com a etapa válida e bloqueia a inválida, com formType e sem valores', async () => {
    const form = makeForm(createSampleDengueForm())
    expect(await validateDengueStep(form, 'residence')).toBe(true)
    form.setValue('residence.phone', '(99) 8877')
    expect(await validateDengueStep(form, 'residence')).toBe(false)
    expect(await validateDengueStep(form, 'clinical')).toBe(true) // escopo da etapa
    expect(await validateDengueForm(form)).toMatchObject({ ok: false, firstInvalidStep: 1 })

    const events = getRecentDiagnostics()
    expect(events).toHaveLength(2)
    expect(events[0]).toMatchObject({ event: 'validation_error', formType: 'dengue', step: 'residence', field: 'residence.phone' })
    const log = JSON.stringify(events.map(({ timestamp: _t, sessionId: _s, correlationId: _c, ...e }) => e))
    for (const secret of ['8877', 'JOÃO', 'Acácias', 'Hospital Fictício', 'Pâncreas']) expect(log).not.toContain(secret)
  })
})
