/** Opções com os códigos e textos impressos na ficha SINAN Dengue/Chikungunya (SVS, 14/03/2016). */
export interface DengueOption<V extends string = string> {
  value: V
  label: string
}

const coded = <const T extends Record<string, string>>(map: T, order: (keyof T & string)[]) =>
  order.map((value) => ({ value, label: `${value} - ${map[value]}` }))

export const DISEASE_OPTIONS = coded({ '1': 'Dengue', '2': 'Chikungunya' }, ['1', '2'])

/** Campos 33, 34, 68 e 70. Vazio (`''`) = ainda não respondido. */
export const ANSWER_OPTIONS = coded({ '1': 'Sim', '2': 'Não' }, ['1', '2'])

export const HOSPITALIZATION_OPTIONS = coded({ '1': 'Sim', '2': 'Não', '9': 'Ignorado' }, ['1', '2', '9'])

export const AGE_UNIT_OPTIONS = coded({ '1': 'Hora', '2': 'Dia', '3': 'Mês', '4': 'Ano' }, ['1', '2', '3', '4'])

export const SEX_OPTIONS = coded({ M: 'Masculino', F: 'Feminino', I: 'Ignorado' }, ['M', 'F', 'I'])

export const PREGNANCY_OPTIONS = coded(
  {
    '1': '1º Trimestre',
    '2': '2º Trimestre',
    '3': '3º Trimestre',
    '4': 'Idade gestacional ignorada',
    '5': 'Não',
    '6': 'Não se aplica',
    '9': 'Ignorado',
  },
  ['1', '2', '3', '4', '5', '6', '9'],
)

export const RACE_OPTIONS = coded(
  { '1': 'Branca', '2': 'Preta', '3': 'Amarela', '4': 'Parda', '5': 'Indígena', '9': 'Ignorado' },
  ['1', '2', '3', '4', '5', '9'],
)

export const EDUCATION_OPTIONS = coded(
  {
    '0': 'Analfabeto',
    '1': '1ª a 4ª série incompleta do EF (antigo primário ou 1º grau)',
    '2': '4ª série completa do EF (antigo primário ou 1º grau)',
    '3': '5ª à 8ª série incompleta do EF (antigo ginásio ou 1º grau)',
    '4': 'Ensino fundamental completo (antigo ginásio ou 1º grau)',
    '5': 'Ensino médio incompleto (antigo colegial ou 2º grau)',
    '6': 'Ensino médio completo (antigo colegial ou 2º grau)',
    '7': 'Educação superior incompleta',
    '8': 'Educação superior completa',
    '9': 'Ignorado',
    '10': 'Não se aplica',
  },
  ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10'],
)

/** Campo 33 — Sinais clínicos. */
export const CLINICAL_SIGNS = [
  { key: 'fever', label: 'Febre' },
  { key: 'myalgia', label: 'Mialgia' },
  { key: 'headache', label: 'Cefaleia' },
  { key: 'exanthema', label: 'Exantema' },
  { key: 'vomiting', label: 'Vômito' },
  { key: 'nausea', label: 'Náuseas' },
  { key: 'backPain', label: 'Dor nas costas' },
  { key: 'conjunctivitis', label: 'Conjuntivite' },
  { key: 'arthritis', label: 'Artrite' },
  { key: 'severeArthralgia', label: 'Artralgia intensa' },
  { key: 'petechiae', label: 'Petéquias' },
  { key: 'leukopenia', label: 'Leucopenia' },
  { key: 'positiveTourniquetTest', label: 'Prova do laço positiva' },
  { key: 'retroOrbitalPain', label: 'Dor retroorbital' },
] as const

/** Campo 34 — Doenças pré-existentes. */
export const PREEXISTING_CONDITIONS = [
  { key: 'diabetes', label: 'Diabetes' },
  { key: 'hematologicDiseases', label: 'Doenças hematológicas' },
  { key: 'liverDiseases', label: 'Hepatopatias' },
  { key: 'chronicKidneyDisease', label: 'Doença renal crônica' },
  { key: 'arterialHypertension', label: 'Hipertensão arterial' },
  { key: 'pepticAcidDisease', label: 'Doença ácido-péptica' },
  { key: 'autoimmuneDiseases', label: 'Doenças auto-imunes' },
] as const

/** Campo 68 — Dengue com sinais de alarme. */
export const ALARM_SIGNS = [
  { key: 'posturalHypotension', label: 'Hipotensão postural e/ou lipotímia' },
  { key: 'abruptPlateletDrop', label: 'Queda abrupta de plaquetas' },
  { key: 'persistentVomiting', label: 'Vômitos persistentes' },
  { key: 'abdominalPain', label: 'Dor abdominal intensa e contínua' },
  { key: 'lethargyOrIrritability', label: 'Letargia ou irritabilidade' },
  { key: 'mucosalBleeding', label: 'Sangramento de mucosa/outras hemorragias' },
  { key: 'hematocritIncrease', label: 'Aumento progressivo do hematócrito' },
  { key: 'hepatomegaly', label: 'Hepatomegalia >= 2 cm' },
  { key: 'fluidAccumulation', label: 'Acúmulo de líquidos' },
] as const

/** Campo 70 — Dengue grave, com os três subgrupos impressos na ficha. */
export const PLASMA_LEAKAGE_SIGNS = [
  { key: 'weakPulse', label: 'Pulso débil ou indetectável' },
  { key: 'convergentBloodPressure', label: 'PA convergente <= 20 mmHg' },
  { key: 'capillaryRefillTime', label: 'Tempo de enchimento capilar >= 3 segundos' },
  { key: 'fluidRespiratoryFailure', label: 'Acúmulo de líquidos com insuficiência respiratória' },
  { key: 'tachycardia', label: 'Taquicardia' },
  { key: 'coldExtremities', label: 'Extremidades frias' },
  { key: 'lateArterialHypotension', label: 'Hipotensão arterial em fase tardia' },
] as const
export const SEVERE_BLEEDING_SIGNS = [
  { key: 'hematemesis', label: 'Hematêmese' },
  { key: 'melena', label: 'Melena' },
  { key: 'metrorrhagia', label: 'Metrorragia volumosa' },
  { key: 'cnsBleeding', label: 'Sangramento do SNC' },
] as const
export const ORGAN_INVOLVEMENT_SIGNS = [
  { key: 'astAltAbove1000', label: 'AST/ALT > 1.000' },
  { key: 'myocarditis', label: 'Miocardite' },
  { key: 'alteredConsciousness', label: 'Alteração da consciência' },
  { key: 'otherOrgans', label: 'Outros órgãos' },
] as const
export const SEVERE_DENGUE_SIGNS = [...PLASMA_LEAKAGE_SIGNS, ...SEVERE_BLEEDING_SIGNS, ...ORGAN_INVOLVEMENT_SIGNS] as const

/**
 * Textos fixos da instituição (campos 4, 5, 6, 17 e investigador). No PDF original
 * estes espaços estão EM BRANCO — os textos só existem na versão anotada —, por isso
 * o gerador os escreve uma única vez. Não são campos do formulário.
 */
export const FIXED_TEXTS = {
  notificationState: 'SP',
  notificationCity: 'Catanduva',
  healthUnit: 'Hospital Padre Albino',
  residenceState: 'SP',
  investigatorUnit: 'Catanduva / Hospital Padre Albino',
} as const

export const labelOfOption = (options: readonly DengueOption[], value: string | undefined): string =>
  options.find((o) => o.value === value)?.label ?? ''
