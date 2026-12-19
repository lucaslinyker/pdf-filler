# Ficha de Dengue / Chikungunya

Preenche a ficha **SINAN – Investigação Dengue e Febre de Chikungunya (SVS, 14/03/2016)**, de duas páginas,
sobre o PDF original. É independente da ficha de COVID-19: schema, valores padrão, etapas e coordenadas próprios.

## Estrutura

| Arquivo | Papel |
|---|---|
| `src/features/dengue/dengue.options.ts` | Códigos e rótulos da ficha; textos fixos da instituição |
| `src/features/dengue/dengue.types.ts` / `dengue.schema.ts` / `dengue.defaults.ts` | Modelo, validação Zod e valores iniciais |
| `src/features/dengue/dengue.answers.ts` | Preenchimento em massa e contagem de respostas em branco |
| `src/features/dengue/dengue.steps.ts` | Etapas e validação por etapa |
| `src/features/dengue/dengue.field-mapper.ts` | Dados → operações de desenho por página |
| `src/features/dengue/components/` | Telas das etapas e revisão |
| `src/services/pdf/dengue-generator.ts` | Geração do PDF |
| `src/services/pdf/templates/dengue-2016/coordinates.ts` | **Único** lugar com posições |
| `public/templates/dengue-2016/template.pdf` | Cópia byte a byte de `Ficha_DENGUE.pdf` (um teste confere o SHA-256) |

Compartilhado com a COVID: `services/pdf/pdf-engine.ts` (desenho), `services/forms/form-validation.ts`
(validação com diagnóstico), `hooks/useFormWorkflow.ts` (etapas, geração, proteção contra perda de dados),
`components/layout/FormWorkspace.tsx` (tela) e `components/review/`.

## Campos

| Etapa | Campos da ficha |
|---|---|
| Identificação | 2, 3, 7, 8 a 16 (4, 5 e 6 aparecem só como informação) |
| Residência | 18, 20, 21, 22, 23, 26, 27, 28 (17 só como informação) |
| Dados clínicos | 31, 32, 33, 34 |
| Internação e gravidade | 50, 51 a 55 (condicionais), 68, 70 |

**Omitidos** (sem campo na tela e sem coordenada): 1 (o modelo já traz "2 - Individual" impresso), 19, 24, 25, 29, 30, 35 a 49, 56 a 67, 69, 71, todos os
códigos IBGE e de unidade, observações adicionais e nome/função/assinatura do investigador.

### Textos fixos

`SP`, `Catanduva`, `Hospital Padre Albino` (campos 4, 5, 6, 17) e `Catanduva / Hospital Padre Albino`
(investigador) **não existem no PDF original**: só na versão anotada. O gerador os escreve uma única vez, a partir
de `FIXED_TEXTS`. Para usar em outra unidade, altere essa constante.

## Comportamento

- **Valores padrão:** campo 2 = `1 - Dengue`; 3 e 31 = data atual do computador, editáveis; 50 = `2 - Não`;
  7 (primeiros sintomas), 33, 34, 68 e 70 em branco.
- **Nada é obrigatório** além do que já tem valor inicial. Valida-se apenas o formato do que foi preenchido.
- **"Marcar respostas em branco como Não":** está nas etapas 3 e 4 e age sobre as 45 respostas dos campos 33, 34, 68
  e 70 de uma vez. Só preenche as vazias com `2`; respostas `1` e `2` e todos os outros campos ficam como estão.
- **Hospitalização:** 51 a 55 só aparecem, são validados e vão para o PDF quando o campo 50 é `1 - Sim`. Mudar para
  `2` ou `9` oculta os dados sem apagá-los.
- **Outros órgãos (70):** a especificação só aparece e só é impressa com resposta `1 - Sim`.
- **Dengue ↔ Chikungunya:** nada é apagado; um aviso pede a revisão das respostas clínicas.
- **Revisão:** separa Sim, Não e Sem resposta, e avisa quantas estão em branco. Em branco sai em branco no PDF.
- **Trocar ficha:** pede confirmação se houver dados, que são descartados (nada é salvo).

## PDF

Cada quadrado recebe o **código** (`1`, `2`, `M`…), como a ficha pede, e não um X. As coordenadas foram medidas no
PDF original: quadrados pelos traços vetoriais, divisórias das células pela renderização em alta resolução. São
normalizadas (0–1) com origem no canto superior esquerdo.

- Campo 28 tem 10 células: num celular de 11 dígitos, os dois últimos dividem a última célula.
- Campo 55 tem 11 células: telefones de 10 dígitos são alinhados à direita.
- Textos longos têm a fonte reduzida (mínimo 6 pt) e depois são cortados com "…"; a revisão avisa quais.

Para calibrar: `npm run dev`, abra a ficha, use "Preencher com dados fictícios" e ligue "Grade e marcadores".
Sem navegador: `npm run verify:overlay` gera `/tmp/sample-dengue.pdf` e `/tmp/sample-dengue-debug.pdf`.

## Diagnóstico

Usa a infraestrutura de [observability.md](observability.md). Os eventos levam `formType: dengue` ou `covid`
(tag `form_type` no Sentry), sem nenhum valor do formulário.

## Testes

```bash
npm test                                   # tudo
npx vitest run dengue                      # só a Dengue
```

`dengue-generator.test.ts` lê o PDF gerado com o pdf.js e confere que cada código cai dentro do próprio quadrado,
que os textos impressos continuam lá e que nada é escrito nas regiões excluídas.
