import { ReviewActions, type ReviewActionsProps } from '../../../components/review/ReviewActions'
import { ReviewRows, type ReviewRow } from '../../../components/review/ReviewRows'
import { Button } from '../../../components/ui/Button'
import { Section } from '../../../components/ui/Section'
import { formatDateBr } from '../../../utils/dates'
import {
  CONDITION_OPTIONS,
  EVOLUTION_OPTIONS,
  FINAL_CLASSIFICATION_OPTIONS,
  PCR_RESULT_OPTIONS,
  RACE_OPTIONS,
  SEROLOGY_RESULT_OPTIONS,
  SEROLOGY_TYPE_OPTIONS,
  SEX_OPTIONS,
  SYMPTOM_OPTIONS,
  TEST_STATUS_OPTIONS,
  TEST_TYPE_OPTIONS,
  labelOf,
  type Option,
} from '../notification.options'
import type { NotificationForm } from '../notification.types'

const yesNo = (v: boolean | undefined) => (v === undefined ? '' : v ? 'Sim' : 'Não')
const many = (list: readonly Option[], values: string[]) => values.map((v) => labelOf(list, v)).join(', ')

const buildRows = (f: NotificationForm): Record<'id' | 'clinical' | 'closure', ReviewRow[]> => {
  const i = f.identification
  const c = f.clinical
  const e = f.closure
  const address = [i.street, i.number, i.neighborhood, i.complement].filter(Boolean).join(', ')
  return {
    id: [
      ['Nº da notificação', i.notificationNumber ?? ''],
      ['UF / Município de notificação', [i.notificationState, i.notificationCity].filter(Boolean).join(' · ')],
      ['Tem CPF?', yesNo(i.hasCpf)],
      ['CPF', i.cpf ?? ''],
      ['Estrangeiro?', yesNo(i.isForeign)],
      ['Profissional de saúde?', yesNo(i.isHealthProfessional)],
      ['CBO', i.cbo ?? ''],
      ['Profissional de segurança?', yesNo(i.isSecurityProfessional)],
      ['CNS', i.cns ?? ''],
      ['Nome completo', i.fullName ?? ''],
      ['Nome da mãe', i.motherName ?? ''],
      ['Data de nascimento', formatDateBr(i.birthDate)],
      ['País de origem', i.countryOfOrigin ?? ''],
      ['Passaporte', i.passport ?? ''],
      ['Sexo', labelOf(SEX_OPTIONS, i.sex)],
      ['Raça/Cor', [labelOf(RACE_OPTIONS, i.race), i.ethnicity && `Etnia: ${i.ethnicity}`].filter(Boolean).join(' · ')],
      ['CEP', i.zipCode ?? ''],
      ['Estado / Município de residência', [i.residenceState, i.residenceCity].filter(Boolean).join(' · ')],
      ['Endereço', address],
      ['Telefone celular', i.mobilePhone ?? ''],
      ['Telefone de contato', i.contactPhone ?? ''],
    ],
    clinical: [
      ['Data da notificação', formatDateBr(c.notificationDate)],
      ['Início dos sintomas', formatDateBr(c.symptomStartDate)],
      ['Sintomas', [many(SYMPTOM_OPTIONS, c.symptoms), c.otherSymptoms && `(${c.otherSymptoms})`].filter(Boolean).join(' ')],
      ['Condições', many(CONDITION_OPTIONS, c.conditions)],
      ['Estado do teste', labelOf(TEST_STATUS_OPTIONS, c.testStatus)],
      ['Tipo de teste', many(TEST_TYPE_OPTIONS, c.testTypes)],
      ['Data do teste (PCR/Rápidos)', formatDateBr(c.pcrRapidTestDate)],
      ['Data do teste (Sorológico)', formatDateBr(c.serologicalTestDate)],
      ['Resultado (PCR/Rápidos)', labelOf(PCR_RESULT_OPTIONS, c.pcrRapidResult)],
      ['Teste sorológico', many(SEROLOGY_TYPE_OPTIONS, c.serologyTypes)],
      ...SEROLOGY_TYPE_OPTIONS.map(
        (o): ReviewRow => [`Resultado (${o.label})`, labelOf(SEROLOGY_RESULT_OPTIONS, c.serologyResults[o.value])],
      ),
    ],
    closure: [
      ['Evolução do caso', labelOf(EVOLUTION_OPTIONS, e.evolution)],
      ['Classificação final', labelOf(FINAL_CLASSIFICATION_OPTIONS, e.finalClassification)],
      ['Data de encerramento', formatDateBr(e.closureDate)],
      ['Observações', e.observations ?? ''],
    ],
  }
}

interface ReviewPanelProps extends Omit<ReviewActionsProps, 'fieldLabels'> {
  values: NotificationForm
  onEditStep: (step: number) => void
}

const FIELD_LABELS: Record<string, string> = {
  'identification.notificationNumber': 'Número da notificação',
  'identification.notificationCity': 'Município de notificação',
  'identification.cbo': 'CBO',
  'identification.fullName': 'Nome completo',
  'identification.motherName': 'Nome da mãe',
  'identification.countryOfOrigin': 'País de origem',
  'identification.ethnicity': 'Etnia',
  'identification.residenceCity': 'Município de residência',
  'identification.street': 'Logradouro',
  'identification.number': 'Número',
  'identification.neighborhood': 'Bairro',
  'identification.complement': 'Complemento',
  'identification.mobilePhone': 'Telefone celular',
  'identification.contactPhone': 'Telefone de contato',
  'clinical.otherSymptoms': 'Outros sintomas',
  'closure.observations': 'Observações',
}

export function ReviewPanel(props: ReviewPanelProps) {
  const rows = buildRows(props.values)

  return (
    <div className="space-y-5">
      <Section title="1 · Identificação" description="Confira os dados antes de gerar o PDF.">
        <ReviewRows rows={rows.id} />
        <Button className="px-3 py-1 text-xs" onClick={() => props.onEditStep(0)}>Editar</Button>
      </Section>
      <Section title="2 · Dados clínicos epidemiológicos">
        <ReviewRows rows={rows.clinical} />
        <Button className="px-3 py-1 text-xs" onClick={() => props.onEditStep(1)}>Editar</Button>
      </Section>
      <Section title="3 · Encerramento">
        <ReviewRows rows={rows.closure} />
        <Button className="px-3 py-1 text-xs" onClick={() => props.onEditStep(2)}>Editar</Button>
      </Section>

      <ReviewActions {...props} fieldLabels={FIELD_LABELS} />
    </div>
  )
}
