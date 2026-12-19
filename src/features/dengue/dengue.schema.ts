import { z } from 'zod'
import { isValidIsoDate, todayIso } from '../../utils/dates'
import { onlyDigits } from '../../utils/masks'
import { UF_LIST } from '../notification/notification.options'
import {
  AGE_UNIT_OPTIONS,
  ALARM_SIGNS,
  CLINICAL_SIGNS,
  EDUCATION_OPTIONS,
  PREEXISTING_CONDITIONS,
  PREGNANCY_OPTIONS,
  RACE_OPTIONS,
  SEVERE_DENGUE_SIGNS,
  SEX_OPTIONS,
  type DengueOption,
} from './dengue.options'
import type { DengueForm } from './dengue.types'

/**
 * Schema independente da ficha de Dengue/Chikungunya. Nada além dos campos com
 * valor inicial (2 e 50) é obrigatório: valida-se o FORMATO do que foi preenchido.
 */

const text = (max: number) => z.string().max(max, `Máximo de ${max} caracteres`).optional()

const isPhone = (v: string) => [10, 11].includes(onlyDigits(v).length)
const PHONE_MESSAGE = 'Telefone deve ter 10 ou 11 dígitos'

const digits = (exact: number, label: string) =>
  z
    .string()
    .optional()
    .refine((v) => !v || onlyDigits(v).length === exact, `${label} deve ter ${exact} dígitos`)

const isoDate = z
  .string()
  .optional()
  .refine((v) => !v || isValidIsoDate(v), 'Data inválida')

/** Aceita somente os códigos impressos na ficha, ou vazio. */
const code = (options: readonly DengueOption[]) =>
  z
    .string()
    .optional()
    .refine((v) => !v || options.some((o) => o.value === v), 'Opção inválida')

const answer = z.enum(['', '1', '2'])

const answers = <const T extends readonly { key: string }[]>(items: T) =>
  z.object(
    Object.fromEntries(items.map((i) => [i.key, answer])) as Record<T[number]['key'], typeof answer>,
  )

/**
 * Campos 51–55: formatos verificados SOMENTE quando o campo 50 é "1 - Sim".
 * Com "Não"/"Ignorado" eles ficam ocultos e não podem bloquear o usuário.
 */
const hospitalization = z
  .object({
    occurred: z.enum(['1', '2', '9']),
    admissionDate: z.string().optional(),
    state: z.string().optional(),
    city: z.string().optional(),
    hospitalName: z.string().optional(),
    phone: z.string().optional(),
  })
  .superRefine((h, ctx) => {
    if (h.occurred !== '1') return
    const fail = (field: keyof typeof h, message: string) => ctx.addIssue({ code: 'custom', path: [field], message })
    if (h.admissionDate && !isValidIsoDate(h.admissionDate)) fail('admissionDate', 'Data inválida')
    if (h.state && !(UF_LIST as readonly string[]).includes(h.state)) fail('state', 'UF inválida')
    if ((h.city ?? '').length > 60) fail('city', 'Máximo de 60 caracteres')
    if ((h.hospitalName ?? '').length > 80) fail('hospitalName', 'Máximo de 80 caracteres')
    if (h.phone && !isPhone(h.phone)) fail('phone', PHONE_MESSAGE)
  })

export const dengueSchema = z.object({
  identification: z.object({
    disease: z.enum(['1', '2']),
    notificationDate: isoDate,
    symptomOnsetDate: isoDate,
    patientName: text(120),
    birthDate: isoDate.refine((v) => !v || !isValidIsoDate(v) || v <= todayIso(), 'Data de nascimento no futuro'),
    age: z
      .string()
      .optional()
      .refine((v) => !v || /^\d{1,3}$/.test(v), 'Idade: até 3 dígitos'),
    ageUnit: code(AGE_UNIT_OPTIONS),
    sex: code(SEX_OPTIONS),
    pregnancy: code(PREGNANCY_OPTIONS),
    race: code(RACE_OPTIONS),
    education: code(EDUCATION_OPTIONS),
    cns: digits(15, 'Cartão SUS'),
    motherName: text(120),
  }),
  residence: z.object({
    city: text(60),
    neighborhood: text(60),
    street: text(100),
    number: text(10),
    complement: text(80),
    referencePoint: text(80),
    zipCode: digits(8, 'CEP'),
    phone: z
      .string()
      .optional()
      .refine((v) => !v || isPhone(v), PHONE_MESSAGE),
  }),
  clinical: z.object({
    investigationDate: isoDate,
    occupation: text(80),
    signs: answers(CLINICAL_SIGNS),
    conditions: answers(PREEXISTING_CONDITIONS),
  }),
  severity: z.object({
    hospitalization,
    alarmSigns: answers(ALARM_SIGNS),
    severeDengue: answers(SEVERE_DENGUE_SIGNS),
    otherOrgansDescription: text(60),
  }),
}) satisfies z.ZodType<DengueForm>

export type DengueFormInput = z.input<typeof dengueSchema>
