# Observabilidade e diagnóstico de erros

O objetivo é conseguir **investigar** falhas como a do "Avançar"/"Gerar PDF" que pararam de responder
sem **nunca** registrar dados do paciente.

## Como funciona

```
App / hooks / listeners globais / Error Boundary
          │  (somente metadados técnicos)
          ▼
src/services/diagnostics/diagnostics.ts  ──► console ([PDF Filler] …)
          │                              ──► buffer em memória (últimos 50 eventos)
          ▼
   sinks opcionais ──► Sentry (só se VITE_SENTRY_DSN estiver definido)
```

| Arquivo | Papel |
|---|---|
| `services/diagnostics/diagnostics.ts` | Logger: `logDiagnostic`, `reportError`, contexto (etapa atual), correlação, deduplicação, sinks |
| `services/diagnostics/sanitize.ts` | Sanitiza mensagens (aspas, números longos, e-mails), URLs e pilhas |
| `services/diagnostics/validation.ts` | Converte issues do Zod em `{ path, code, message, expected, received }` |
| `services/diagnostics/global-handlers.ts` | `error` e `unhandledrejection` no `window` (registrados uma vez, em `main.tsx`) |
| `services/diagnostics/monitoring.ts` / `sentry.ts` / `sentry-scrub.ts` | Sentry opcional, carregado sob demanda, e o filtro `beforeSend` |
| `components/layout/ErrorBoundary.tsx` | Erros de renderização React + tela amigável |
| `services/forms/form-validation.ts` | Validação por etapa (`next`) e geral (`generate`), com diagnóstico, comum às fichas |

Cada evento tem: `event`, `severity` (`warning` = esperado, `error` = inesperado), `timestamp`,
`sessionId` (muda a cada recarregamento), `correlationId` (liga eventos da mesma operação, por ex.
validação + falha na geração), `formType` (`covid` ou `dengue`), `step`, `action`, `scope` (`step` ou `form`), `code`, `field`, `message`
sanitizada e, conforme o caso, `issues`, `source` (arquivo/linha/coluna), `stack` e `details`.

## Eventos capturados

| Evento | Quando | Severidade |
|---|---|---|
| `validation_error` | Etapa (`next`, escopo `step`) ou formulário inteiro (`generate`, escopo `form`) com campo em formato inválido | warning |
| `validation_mismatch` | O React Hook Form disse "inválido", mas o schema Zod aceita os dados — estado inconsistente | error |
| `navigation_error` | Exceção durante a validação/navegação (ex.: resolver lançando erro) | error |
| `pdf_generation_error` | Falha na geração; `details.phase` = `load_module` (download do chunk) ou `generate` | error |
| `pdf_preview_error` / `template_load_error` | Falha ao exibir o PDF ou baixar o modelo em branco | error |
| `unhandled_error` | `window` `error` (mensagem, arquivo, linha, coluna) | error |
| `unhandled_rejection` | `window` `unhandledrejection` | error |
| `react_render_error` | Erro de render capturado pelo Error Boundary (`details.area` e nomes dos componentes) | error |

Exemplo (`validation_error` ao clicar "Avançar"):

```
[PDF Filler] validation_error
Action: next
Step: clinical
Scope: step
Code: invalid_type
Field: clinical.symptoms
Correlation: 3f9c2a1b
Issues:
- path: clinical.symptoms
  code: invalid_type
  expected: array
  received: undefined
```

`received` é o **tipo** do valor (`undefined`, `string`, `array`…), nunca o conteúdo. Ele existe para
detectar, por exemplo, um array que chegou como `undefined`.

## Onde consultar durante o desenvolvimento

- **Console do navegador**: eventos com o prefixo `[PDF Filler]` (warning para validação, error para o resto).
- **Buffer em memória**: no console, `__pdfFillerDiagnostics()` lista os últimos 50 eventos (somente em `npm run dev`).
  Use para copiar o histórico quando um problema acontecer, **antes** de recarregar a página.

## Sentry (opcional)

1. Crie um projeto "React" no Sentry e copie o DSN.
2. Crie `.env.local` (ignorado pelo git) a partir de `.env.example`:
   ```
   VITE_SENTRY_DSN=https://<chave>@<org>.ingest.sentry.io/<projeto>
   VITE_SENTRY_ENVIRONMENT=production
   VITE_SENTRY_RELEASE=<hash-do-commit>
   ```
3. `npm run build` — o DSN é embutido no bundle em tempo de build (DSN de frontend é público por natureza;
   não é uma credencial, mas não deve ficar versionado).

Sem `VITE_SENTRY_DSN`, `initMonitoring()` retorna sem fazer nada e o chunk do SDK nunca é baixado.

Configuração adotada (`sentry.ts`):
- `dataCollection` com todas as categorias desligadas (no SDK 11 ele substitui `sendDefaultPii`, e o padrão **coleta**).
- `defaultIntegrations: false`: sem breadcrumbs automáticos (cliques, console, fetch), sem os listeners globais do
  SDK (os erros globais chegam só pelo diagnóstico local → sem captura dupla), sem Session Replay, sem tracing.
- `beforeSend` (`sentry-scrub.ts`): remove `user`, `extra`, request (mantém a URL sem query), variáveis e linhas
  de código dos frames, breadcrumbs que não sejam `diagnostics`, e sanitiza o texto das exceções.
- `validation_error` (esperado) vira apenas breadcrumb; erros inesperados viram eventos com tags `diagnostic_event`,
  `action`, `step`, `code`, `correlation_id` e `session_id`.

### Como verificar se o Sentry está funcionando

1. Configure o DSN e rode `npm run build && npm run preview`.
2. No console do navegador: `setTimeout(() => { throw new Error('teste sentry') })`.
3. O evento `unhandled_error` deve aparecer em *Issues* no Sentry, com a tag `diagnostic_event`.
4. Na aba Network, a requisição para `*.ingest.sentry.io` não deve conter nenhum dado do formulário.

## Testar manualmente cada mecanismo (`npm run dev`)

| Mecanismo | Como provocar | O que esperar |
|---|---|---|
| Validação por etapa | Digite um CPF incompleto e clique "Avançar" | Fica na etapa; `validation_error` com `scope: step` e `identification.cpf` |
| Escopo da etapa | Preencha uma data inválida em Encerramento, volte à Identificação e clique "Avançar" | Avança normalmente (o erro é de outra etapa) |
| Validação geral | Com uma data inválida, vá a Revisão e clique "Gerar PDF" | Volta à etapa com erro; `validation_error` com `scope: form` e `details.invalidSections` |
| Erro JavaScript | Console: `setTimeout(() => { throw new Error('teste') })` | `unhandled_error` com arquivo/linha/coluna |
| Promise rejeitada | Console: `Promise.reject(new Error('teste'))` | `unhandled_rejection` |
| Render React | Em um componente de etapa, adicione temporariamente `throw new Error('teste')` | Painel "Ocorreu um erro inesperado" no lugar da etapa; `react_render_error` com `details.area: form`. "Tentar novamente" ou trocar de etapa restaura; os dados ficam preservados |
| Geração do PDF | Em DevTools > Network, bloqueie `DejaVuSansCondensed.ttf` e gere o PDF | Mensagem de erro na revisão; `pdf_generation_error` com `details.phase` |

## Privacidade (LGPD)

Nunca entram no diagnóstico: valores do formulário (`getValues()`), `issue.input`, o objeto `ZodError`,
nome, CPF, telefone, endereço, datas, sintomas, resultados ou observações. Garantias:

- Os chamadores passam apenas metadados; para validação só se registram caminho, código, mensagem do schema
  (estática) e tipo do valor.
- Toda mensagem livre (erros de bibliotecas) passa por `sanitizeMessage`, que remove trechos entre aspas,
  sequências de 3+ dígitos e e-mails — ex.: `WinAnsi cannot encode "ç"` → `WinAnsi cannot encode [redacted]`.
- Um `ZodError` lançado como exceção é reduzido a `path`/`code` de cada issue.
- Pilhas de chamadas contêm só os frames (arquivo:linha:coluna), sem a primeira linha com a mensagem.
- Nada é gravado em `localStorage`/`sessionStorage`; o buffer vive só na memória da aba.
- Os testes (`diagnostics.test.ts`, `notification.validation.test.ts`) verificam que dados fictícios
  digitados não aparecem nos eventos, no console nem no payload do Sentry após o `beforeSend`.

## Adicionar um novo evento

1. Inclua o nome em `DiagnosticEventName` (e, se preciso, a ação em `DiagnosticAction`) em `diagnostics.ts`.
2. Para exceções: `reportError('meu_evento', erro, { action, correlationId, details: { fase: 'x' } })`.
   Para falhas esperadas: `logDiagnostic({ event: 'meu_evento', severity: 'warning', ... })`.
3. Em `details`, use apenas strings/números/booleanos técnicos — nunca valores do formulário.
4. Escreva um teste que confirme que nenhum dado fictício aparece em `getRecentDiagnostics()`.

## Limitações

- Sem source maps enviados ao Sentry: as pilhas de produção ficam minificadas (configure o
  `@sentry/vite-plugin` no CI, se quiser).
- O buffer local se perde ao recarregar a página: copie `__pdfFillerDiagnostics()` antes.
- `sanitizeMessage` é heurística; por isso as camadas acima já evitam passar valores e o `beforeSend` repete a limpeza.
- Erros de recursos (`<img>`, `<script>` que falham ao carregar) não disparam `error` no `window` sem captura e não são registrados.
