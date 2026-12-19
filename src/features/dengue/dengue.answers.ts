import type { UseFormGetValues, UseFormSetValue } from 'react-hook-form'
import { ALARM_SIGNS, CLINICAL_SIGNS, PREEXISTING_CONDITIONS, SEVERE_DENGUE_SIGNS } from './dengue.options'
import type { DengueFormInput } from './dengue.schema'
import type { DengueForm } from './dengue.types'

/** Caminhos de todas as respostas Sim/Não dos campos 33, 34, 68 e 70 — e de mais nenhum outro. */
export const CLINICAL_ANSWER_PATHS = [
  ...CLINICAL_SIGNS.map((i) => `clinical.signs.${i.key}` as const),
  ...PREEXISTING_CONDITIONS.map((i) => `clinical.conditions.${i.key}` as const),
  ...ALARM_SIGNS.map((i) => `severity.alarmSigns.${i.key}` as const),
  ...SEVERE_DENGUE_SIGNS.map((i) => `severity.severeDengue.${i.key}` as const),
]

interface FormWriter {
  getValues: UseFormGetValues<DengueFormInput>
  setValue: UseFormSetValue<DengueFormInput>
}

/**
 * "Marcar respostas em branco como Não": grava `2` somente onde não há resposta,
 * pelo estado do React Hook Form. Devolve quantas respostas foram preenchidas.
 */
export function fillBlankAnswersWithNo({ getValues, setValue }: FormWriter): number {
  const blank = CLINICAL_ANSWER_PATHS.filter((path) => !getValues(path))
  for (const path of blank) setValue(path, '2', { shouldDirty: true })
  return blank.length
}

/** Respostas ainda em branco, por campo da ficha. */
export function countBlankAnswers(form: DengueForm) {
  const blanks = (group: Record<string, string>) => Object.values(group).filter((v) => !v).length
  const byField = {
    33: blanks(form.clinical.signs),
    34: blanks(form.clinical.conditions),
    68: blanks(form.severity.alarmSigns),
    70: blanks(form.severity.severeDengue),
  }
  return { byField, total: byField[33] + byField[34] + byField[68] + byField[70] }
}
