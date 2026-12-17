import { TextField } from '../../../components/form/fields'
import { FieldGrid, Section } from '../../../components/ui/Section'
import { maskCep, maskPhone } from '../../../utils/masks'
import { FIXED_TEXTS } from '../dengue.options'
import { FixedValue } from './FixedValue'

/** Campos 17, 18, 20 a 23 e 26 a 28. */
export function ResidenceStep() {
  return (
    <Section title="Dados de residência">
      <FieldGrid>
        <FixedValue label="UF de residência" value={FIXED_TEXTS.residenceState} />
        <TextField name="residence.city" label="Município de residência" maxLength={60} />
        <TextField name="residence.zipCode" label="CEP" mask={maskCep} inputMode="numeric" placeholder="00000-000" />
        <TextField name="residence.neighborhood" label="Bairro" maxLength={60} />
      </FieldGrid>
      <TextField name="residence.street" label="Logradouro (rua, avenida...)" maxLength={100} />
      <FieldGrid>
        <TextField name="residence.number" label="Número" maxLength={10} />
        <TextField name="residence.complement" label="Complemento (apto., casa...)" maxLength={80} />
        <TextField name="residence.referencePoint" label="Ponto de referência" maxLength={80} />
        <TextField
          name="residence.phone"
          label="(DDD) Telefone"
          type="tel"
          mask={maskPhone}
          inputMode="tel"
          placeholder="(00) 00000-0000"
        />
      </FieldGrid>
    </Section>
  )
}
