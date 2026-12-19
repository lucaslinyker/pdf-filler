import { todayIso } from '../../utils/dates'
import { ALARM_SIGNS, CLINICAL_SIGNS, PREEXISTING_CONDITIONS, SEVERE_DENGUE_SIGNS } from './dengue.options'
import type { Answer, DengueForm } from './dengue.types'

const blankAnswers = <const T extends readonly { key: string }[]>(items: T) =>
  Object.fromEntries(items.map((i) => [i.key, ''])) as Record<T[number]['key'], Answer>

/**
 * Nova ficha: Dengue, sem hospitalização e datas 3 e 31 com o dia atual.
 * As respostas clínicas (33, 34, 68 e 70) começam em branco de propósito.
 */
export const createEmptyDengueForm = (now: Date = new Date()): DengueForm => ({
  identification: {
    disease: '1',
    notificationDate: todayIso(now),
    symptomOnsetDate: '', // sem sugestão: só quem preenche sabe a data
    patientName: '',
    birthDate: '',
    age: '',
    ageUnit: '',
    sex: '',
    pregnancy: '',
    race: '',
    education: '',
    cns: '',
    motherName: '',
  },
  residence: {
    city: '',
    neighborhood: '',
    street: '',
    number: '',
    complement: '',
    referencePoint: '',
    zipCode: '',
    phone: '',
  },
  clinical: {
    investigationDate: todayIso(now),
    occupation: '',
    signs: blankAnswers(CLINICAL_SIGNS),
    conditions: blankAnswers(PREEXISTING_CONDITIONS),
  },
  severity: {
    hospitalization: { occurred: '2', admissionDate: '', state: '', city: '', hospitalName: '', phone: '' },
    alarmSigns: blankAnswers(ALARM_SIGNS),
    severeDengue: blankAnswers(SEVERE_DENGUE_SIGNS),
    otherOrgansDescription: '',
  },
})

const alternate = <K extends string>(record: Record<K, Answer>) =>
  Object.fromEntries(Object.keys(record).map((k, i) => [k, i % 2 === 0 ? '1' : '2'])) as Record<K, Answer>

/** Dados FICTÍCIOS para testes e calibração: preenche todos os campos da ficha. */
export const createSampleDengueForm = (): DengueForm => {
  const base = createEmptyDengueForm(new Date(2026, 10, 1))
  return {
    identification: {
      disease: '1',
      notificationDate: '2026-11-01',
      symptomOnsetDate: '2026-10-28',
      patientName: 'JOÃO AUGUSTO DA CONCEIÇÃO PEREIRA',
      birthDate: '1985-03-27',
      age: '41',
      ageUnit: '4',
      sex: 'M',
      pregnancy: '6',
      race: '4',
      education: '10',
      cns: '123 4567 8901 2345',
      motherName: 'MARIA APARECIDA DA CONCEIÇÃO',
    },
    residence: {
      city: 'Município de Teste',
      neighborhood: 'Jardim Ação',
      street: 'Rua das Acácias, ônibus e açaí',
      number: '1234',
      complement: 'Apto 12 – Bloco B',
      referencePoint: 'Próximo à praça da estação',
      zipCode: '15800-000',
      phone: '(17) 99999-0000',
    },
    clinical: {
      investigationDate: '2026-11-02',
      occupation: 'Técnico de manutenção',
      signs: alternate(base.clinical.signs),
      conditions: alternate(base.clinical.conditions),
    },
    severity: {
      hospitalization: {
        occurred: '1',
        admissionDate: '2026-11-03',
        state: 'SP',
        city: 'São José do Teste',
        hospitalName: 'Hospital Fictício da Conceição',
        phone: '(17) 3333-0000',
      },
      alarmSigns: alternate(base.severity.alarmSigns),
      severeDengue: { ...alternate(base.severity.severeDengue), otherOrgans: '1' },
      otherOrgansDescription: 'Pâncreas (fictício)',
    },
  }
}
