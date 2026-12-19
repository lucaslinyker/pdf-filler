import type { ALARM_SIGNS, CLINICAL_SIGNS, PREEXISTING_CONDITIONS, SEVERE_DENGUE_SIGNS } from './dengue.options'

/** '1' = Sim, '2' = Não, '' = ainda não respondido (nunca interpretado como Não). */
export type Answer = '' | '1' | '2'
export type Disease = '1' | '2'
export type HospitalizationAnswer = '1' | '2' | '9'

export type ClinicalSignKey = (typeof CLINICAL_SIGNS)[number]['key']
export type PreexistingConditionKey = (typeof PREEXISTING_CONDITIONS)[number]['key']
export type AlarmSignKey = (typeof ALARM_SIGNS)[number]['key']
export type SevereDengueKey = (typeof SEVERE_DENGUE_SIGNS)[number]['key']

/** Comentários `nº` = número do campo na ficha. Datas em ISO `AAAA-MM-DD`. */
export interface DengueForm {
  identification: {
    disease: Disease // 2
    notificationDate?: string // 3
    symptomOnsetDate?: string // 7
    patientName?: string // 8
    birthDate?: string // 9
    age?: string // 10
    ageUnit?: string // 10
    sex?: string // 11
    pregnancy?: string // 12
    race?: string // 13
    education?: string // 14
    cns?: string // 15
    motherName?: string // 16
  }
  residence: {
    city?: string // 18
    neighborhood?: string // 20
    street?: string // 21
    number?: string // 22
    complement?: string // 23
    referencePoint?: string // 26
    zipCode?: string // 27
    phone?: string // 28
  }
  clinical: {
    investigationDate?: string // 31
    occupation?: string // 32
    signs: Record<ClinicalSignKey, Answer> // 33
    conditions: Record<PreexistingConditionKey, Answer> // 34
  }
  severity: {
    hospitalization: {
      occurred: HospitalizationAnswer // 50
      admissionDate?: string // 51
      state?: string // 52
      city?: string // 53
      hospitalName?: string // 54
      phone?: string // 55
    }
    alarmSigns: Record<AlarmSignKey, Answer> // 68
    severeDengue: Record<SevereDengueKey, Answer> // 70
    otherOrgansDescription?: string // 70 — "Outros órgãos, especificar"
  }
}
