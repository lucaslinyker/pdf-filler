import { ReviewActions, type ReviewActionsProps } from '../../../components/review/ReviewActions'
import { ReviewRows, type ReviewRow } from '../../../components/review/ReviewRows'
import { Button } from '../../../components/ui/Button'
import { Section } from '../../../components/ui/Section'
import { formatDateBr } from '../../../utils/dates'
import { countBlankAnswers } from '../dengue.answers'
import {
  AGE_UNIT_OPTIONS,
  ALARM_SIGNS,
  CLINICAL_SIGNS,
  DISEASE_OPTIONS,
  EDUCATION_OPTIONS,
  FIXED_TEXTS,
  HOSPITALIZATION_OPTIONS,
  PREEXISTING_CONDITIONS,
  PREGNANCY_OPTIONS,
  RACE_OPTIONS,
  SEVERE_DENGUE_SIGNS,
  SEX_OPTIONS,
  labelOfOption,
} from '../dengue.options'
import type { Answer, DengueForm } from '../dengue.types'

/** Agrupa as respostas de um campo em Sim / Não / Sem resposta. */
const answerRows = <K extends string>(
  items: readonly { key: K; label: string }[],
  values: Record<K, Answer>,
): ReviewRow[] => {
  const list = (answer: Answer) =>
    items
      .filter((i) => values[i.key] === answer)
      .map((i) => i.label)
      .join(', ')
  return [
    ['1 - Sim', list('1')],
    ['2 - Não', list('2')],
    ['Sem resposta', list('')],
  ]
}

const buildRows = (f: DengueForm) => {
  const i = f.identification
  const r = f.residence
  const h = f.severity.hospitalization
  const identification: ReviewRow[] = [
    ['Agravo/doença', labelOfOption(DISEASE_OPTIONS, i.disease)],
    ['Data da notificação', formatDateBr(i.notificationDate)],
    ['Data dos primeiros sintomas', formatDateBr(i.symptomOnsetDate)],
    ['UF e município de notificação', `${FIXED_TEXTS.notificationState} · ${FIXED_TEXTS.notificationCity}`],
    ['Unidade de saúde', FIXED_TEXTS.healthUnit],
    ['Nome do paciente', i.patientName ?? ''],
    ['Data de nascimento', formatDateBr(i.birthDate)],
    ['Idade', i.age ? [i.age, labelOfOption(AGE_UNIT_OPTIONS, i.ageUnit) || 'unidade não informada'].join(' · ') : ''],
    ['Sexo', labelOfOption(SEX_OPTIONS, i.sex)],
    ['Gestante', labelOfOption(PREGNANCY_OPTIONS, i.pregnancy)],
    ['Raça/Cor', labelOfOption(RACE_OPTIONS, i.race)],
    ['Escolaridade', labelOfOption(EDUCATION_OPTIONS, i.education)],
    ['Cartão SUS', i.cns ?? ''],
    ['Nome da mãe', i.motherName ?? ''],
  ]
  const residence: ReviewRow[] = [
    ['UF e município de residência', [FIXED_TEXTS.residenceState, r.city].filter(Boolean).join(' · ')],
    ['Logradouro', r.street ?? ''],
    ['Número', r.number ?? ''],
    ['Complemento', r.complement ?? ''],
    ['Bairro', r.neighborhood ?? ''],
    ['Ponto de referência', r.referencePoint ?? ''],
    ['CEP', r.zipCode ?? ''],
    ['Telefone', r.phone ?? ''],
  ]
  const investigation: ReviewRow[] = [
    ['Data da investigação', formatDateBr(f.clinical.investigationDate)],
    ['Ocupação', f.clinical.occupation ?? ''],
  ]
  const hospitalization: ReviewRow[] = [
    ['Ocorreu hospitalização?', labelOfOption(HOSPITALIZATION_OPTIONS, h.occurred)],
    // Dados hospitalares só vão para o PDF com "1 - Sim"; a revisão mostra o mesmo.
    ...(h.occurred === '1'
      ? ([
          ['Data da internação', formatDateBr(h.admissionDate)],
          ['UF e município do hospital', [h.state, h.city].filter(Boolean).join(' · ')],
          ['Nome do hospital', h.hospitalName ?? ''],
          ['Telefone do hospital', h.phone ?? ''],
        ] satisfies ReviewRow[])
      : []),
  ]
  const severe = answerRows(SEVERE_DENGUE_SIGNS, f.severity.severeDengue)
  if (f.severity.severeDengue.otherOrgans === '1') {
    severe.push(['Outros órgãos, especificar', f.severity.otherOrgansDescription ?? ''])
  }
  return { identification, residence, investigation, hospitalization, severe }
}

const FIELD_LABELS: Record<string, string> = {
  'identification.patientName': 'Nome do paciente',
  'identification.motherName': 'Nome da mãe',
  'residence.city': 'Município de residência',
  'residence.neighborhood': 'Bairro',
  'residence.street': 'Logradouro',
  'residence.number': 'Número',
  'residence.complement': 'Complemento',
  'residence.referencePoint': 'Ponto de referência',
  'clinical.occupation': 'Ocupação',
  'severity.hospitalization.city': 'Município do hospital',
  'severity.hospitalization.hospitalName': 'Nome do hospital',
  'severity.otherOrgansDescription': 'Outros órgãos',
}

interface DengueReviewPanelProps extends Omit<ReviewActionsProps, 'fieldLabels'> {
  values: DengueForm
  onEditStep: (step: number) => void
}

function SubTitle({ children }: { children: string }) {
  return <h4 className="text-sm font-medium text-slate-800">{children}</h4>
}

export function DengueReviewPanel({ values, onEditStep, ...actions }: DengueReviewPanelProps) {
  const rows = buildRows(values)
  const blank = countBlankAnswers(values)
  const edit = (step: number) => (
    <Button className="px-3 py-1 text-xs" onClick={() => onEditStep(step)}>
      Editar
    </Button>
  )

  return (
    <div className="space-y-5">
      {blank.total > 0 && (
        <p role="status" className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
          <strong>{blank.total} resposta(s) clínica(s) em branco</strong> (campo 33: {blank.byField[33]} · 34:{' '}
          {blank.byField[34]} · 68: {blank.byField[68]} · 70: {blank.byField[70]}). Elas sairão em branco no PDF.
        </p>
      )}
      <Section title="1 · Identificação" description="Confira os dados antes de gerar o PDF.">
        <ReviewRows rows={rows.identification} />
        {edit(0)}
      </Section>
      <Section title="2 · Residência">
        <ReviewRows rows={rows.residence} />
        {edit(1)}
      </Section>
      <Section title="3 · Dados clínicos">
        <ReviewRows rows={rows.investigation} />
        <SubTitle>Sinais clínicos</SubTitle>
        <ReviewRows rows={answerRows(CLINICAL_SIGNS, values.clinical.signs)} />
        <SubTitle>Doenças pré-existentes</SubTitle>
        <ReviewRows rows={answerRows(PREEXISTING_CONDITIONS, values.clinical.conditions)} />
        {edit(2)}
      </Section>
      <Section title="4 · Internação e gravidade">
        <ReviewRows rows={rows.hospitalization} />
        <SubTitle>Dengue com sinais de alarme</SubTitle>
        <ReviewRows rows={answerRows(ALARM_SIGNS, values.severity.alarmSigns)} />
        <SubTitle>Dengue grave</SubTitle>
        <ReviewRows rows={rows.severe} />
        {edit(3)}
      </Section>
      <ReviewActions {...actions} fieldLabels={FIELD_LABELS} />
    </div>
  )
}
