/**
 * Mapeamento do modelo `dengue-2016` (SINAN Dengue/Chikungunya, SVS 14/03/2016).
 *
 * Medidas extraídas do PDF original, em pontos com origem no CANTO SUPERIOR
 * ESQUERDO (página 595 × 842 pt): quadrados pelos traços vetoriais e divisórias
 * das células (`| | |`) pela renderização em alta resolução. Os auxiliares
 * convertem para coordenadas NORMALIZADAS (0–1), usadas pelo motor.
 *
 * Campos não utilizados (19, 24, 25, 29, 30, 35–49, 56–67, 69, 71 e códigos
 * IBGE/unidade) não têm coordenada: é impossível o gerador escrever neles.
 */
import type { AlarmSignKey, ClinicalSignKey, PreexistingConditionKey, SevereDengueKey } from '../../../../features/dengue/dengue.types'
import type { CellsFieldSpec, TextFieldSpec } from '../../types'

export const PAGE = { width: 595, height: 842 } as const

const nx = (v: number) => v / PAGE.width
const ny = (v: number) => v / PAGE.height

/** Quadrado de código: bordas esquerda/superior/direita/inferior. O código sai centralizado. */
const square = (left: number, top: number, right: number, bottom: number, fontSize = 9): CellsFieldSpec => ({
  xs: [nx((left + right) / 2)],
  y: ny((top + bottom) / 2),
  fontSize,
})

/** Células: divisórias em ordem (n + 1 bordas → n células) e centro vertical do caractere. */
const cells = (edges: number[], y: number, fontSize = 9): CellsFieldSpec => ({
  xs: edges.slice(1).map((right, i) => nx((edges[i] + right) / 2)),
  y: ny(y),
  fontSize,
})

/** Texto livre: início, centro vertical da linha e limite direito disponível. */
const text = (x: number, y: number, right: number, fontSize = 9): TextFieldSpec => ({
  x: nx(x),
  y: ny(y),
  fontSize,
  maxWidth: nx(right - x),
})

export const page1 = {
  disease: square(346.6, 171.7, 357.4, 182.2), // 2
  notificationDate: cells([446, 461.7, 476.8, 490.7, 505.2, 519.5, 534.4, 549.3, 564.5], 187), // 3
  notificationState: cells([54.8, 68.6, 81.7], 216), // 4 (fixo)
  notificationCity: text(88, 214.3, 470), // 5 (fixo)
  healthUnit: text(58, 243, 334), // 6 (fixo)
  symptomOnsetDate: cells([443.5, 458.8, 474.4, 487.9, 502.8, 516.7, 531.5, 546.4, 561.5], 243), // 7
  patientName: text(54, 273, 430), // 8
  birthDate: cells([442.5, 457.9, 472.8, 486.9, 502.5, 515.7, 530.6, 545.5, 560.5], 274.5), // 9
  age: cells([58, 73.2, 87.3, 101.5], 304), // 10
  ageUnit: square(106.8, 291.9, 117.4, 302.7), // 10
  sex: square(229.2, 284.7, 240, 295.5), // 11
  pregnancy: square(423.8, 284.7, 434.6, 295.5), // 12
  race: square(548.9, 285.4, 559.7, 296.2), // 13
  education: square(549.4, 314.5, 560.2, 325.3, 8), // 14 ("10" tem dois dígitos)
  cns: cells([50.6, 61.4, 73.1, 84.9, 96.7, 108.4, 120.2, 131.9, 143.7, 155.4, 167.2, 179, 190.7, 202.5, 214.2, 226.2], 365), // 15
  motherName: text(232, 363.2, 558), // 16
  residenceState: cells([51.7, 65.5, 78.4], 394.8), // 17 (fixo)
  city: text(84, 393, 320), // 18
  neighborhood: text(55, 418, 187), // 20
  street: text(196, 419.5, 474), // 21
  number: text(55, 442.2, 104), // 22
  complement: text(112, 442.6, 402), // 23
  referencePoint: text(217, 469.5, 447), // 26
  // 27 — cinco células, o "-" impresso (x ≈ 522–526) e mais três células
  zipCode: {
    xs: [460.1, 474.5, 489.3, 504.2, 516.8, 531.6, 544.3, 557.9].map(nx),
    y: ny(471.5),
    fontSize: 9,
  } as CellsFieldSpec,
  phone: cells([52.1, 65.9, 80.8, 95.7, 110.6, 125.5, 140.3, 155.2, 170.1, 185, 200.2], 496.3), // 28
  investigationDate: cells([60, 75.3, 90, 103.9, 118, 131.9, 146.8, 161.7, 175.5], 543.2), // 31
  occupation: text(184, 542, 560), // 32
  // 33
  signs: {
    fever: square(55, 570.3, 67.7, 582.8),
    myalgia: square(55, 585.2, 67.7, 597.9),
    headache: square(100.8, 569.6, 113.3, 582.1),
    exanthema: square(100.8, 584.5, 113.3, 597.2),
    vomiting: square(158.6, 570.3, 171.1, 583),
    nausea: square(158.6, 585.2, 171.1, 597.9),
    backPain: square(215.5, 571, 228, 583.8),
    conjunctivitis: square(215.5, 585.9, 228, 598.6),
    arthritis: square(298.8, 568.9, 311.3, 581.4),
    severeArthralgia: square(298.8, 583.8, 311.3, 596.5),
    petechiae: square(386.4, 567.2, 399.1, 579.9),
    leukopenia: square(386.4, 582.3, 399.1, 595),
    positiveTourniquetTest: square(470.4, 567.2, 483.1, 579.9),
    retroOrbitalPain: square(470.4, 585.2, 483.1, 597.9),
  } satisfies Record<ClinicalSignKey, CellsFieldSpec>,
  // 34
  conditions: {
    diabetes: square(54.2, 621.9, 66.7, 634.6),
    hematologicDiseases: square(54.2, 637.8, 67, 650.5),
    liverDiseases: square(189.4, 619.8, 202.6, 633),
    chronicKidneyDisease: square(188.6, 635.6, 201.8, 648.8),
    arterialHypertension: square(311.5, 619.8, 324, 632.5),
    pepticAcidDisease: square(310.8, 634.6, 323.3, 647.4),
    autoimmuneDiseases: square(424.1, 619, 436.6, 631.8),
  } satisfies Record<PreexistingConditionKey, CellsFieldSpec>,
}

export const page2 = {
  hospitalized: square(165.4, 47.8, 175.9, 58.4), // 50
  admissionDate: cells([189, 203.7, 218.4, 235.6, 250.1, 260.8, 275.7, 290.6, 305.5], 55.7), // 51
  hospitalState: cells([311.1, 324.9, 343.7], 55.7), // 52
  hospitalCity: text(350, 53, 478), // 53
  hospitalName: text(58, 87.5, 323), // 54
  hospitalPhone: cells([434, 448.7, 460.5, 470.2, 481.9, 493.6, 505.4, 517.1, 528.9, 540.7, 552.4, 564], 88.5), // 55
  // 68
  alarmSigns: {
    posturalHypotension: square(55, 293.6, 67.7, 306.3),
    abruptPlateletDrop: square(55, 308.7, 67.7, 321.4),
    persistentVomiting: square(211.4, 264.8, 223.9, 276.8),
    abdominalPain: square(211, 280.2, 223.4, 292.6),
    lethargyOrIrritability: square(210.2, 296.7, 222.7, 309.4),
    mucosalBleeding: square(209.5, 311.6, 222, 324.3),
    hematocritIncrease: square(343, 266.5, 355.4, 278.7),
    hepatomegaly: square(342.7, 284, 355.2, 296.2),
    fluidAccumulation: square(342.5, 299.4, 355.2, 312.1),
  } satisfies Record<AlarmSignKey, CellsFieldSpec>,
  // 70
  severeDengue: {
    weakPulse: square(56.6, 361.8, 69.1, 374.5),
    convergentBloodPressure: square(56.4, 379, 69.1, 391.8),
    capillaryRefillTime: square(55.7, 395.6, 68.4, 408.3),
    fluidRespiratoryFailure: square(55.7, 410.5, 68.2, 423.2),
    tachycardia: square(200.4, 364.2, 212.9, 376.9),
    coldExtremities: square(200.4, 379, 212.9, 391.8),
    lateArterialHypotension: square(200.4, 395.6, 212.9, 408.3),
    hematemesis: square(331.4, 346.9, 344.2, 359.6),
    melena: square(331.4, 364.2, 344.2, 376.9),
    metrorrhagia: square(426, 345.7, 438.7, 358.2),
    cnsBleeding: square(425.8, 364.2, 438.5, 376.9),
    astAltAbove1000: square(330, 397.8, 342.5, 410.5),
    myocarditis: square(425, 396.3, 437.5, 409),
    alteredConsciousness: square(484.3, 394.9, 496.8, 407.6),
    otherOrgans: square(329.8, 415.8, 342.2, 428.5),
  } satisfies Record<SevereDengueKey, CellsFieldSpec>,
  otherOrgansDescription: text(457, 422.3, 553, 8), // 70 — "especificar"
  investigatorUnit: text(56, 750.5, 452), // Investigador — Município/Unidade (fixo)
}
