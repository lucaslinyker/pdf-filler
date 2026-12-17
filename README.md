# PDF Filler

Preenche fichas de notificação epidemiológica por um formulário web em etapas + revisão, e gera o PDF **sobrepondo** os dados ao PDF original. Fichas disponíveis, escolhidas na tela inicial:

- **COVID-19 / H1N1 / VSR** — e-SUS Notifica, SG suspeito de COVID-19 (05/10/2020)
- **Dengue / Chikungunya** — SINAN, SVS 14/03/2016 (ver [docs/dengue-notification.md](docs/dengue-notification.md))

Tudo roda no navegador: sem backend, banco, login, localStorage ou envio de dados do formulário. O único envio possível é opcional: relatórios técnicos de erro ao Sentry, somente se `VITE_SENTRY_DSN` for configurado (ver [docs/observability.md](docs/observability.md)).

> Ferramenta auxiliar. Não substitui os sistemas oficiais e-SUS Notifica e SINAN.

## Executar
```bash
npm install
npm run dev        # http://localhost:5173
npm test           # vitest
npm run typecheck
npm run build && npm run preview
```
`npm run verify:overlay` gera `/tmp/sample.pdf` e `/tmp/sample-dengue.pdf` e as versões `-debug` (fonte Helvetica, sem fontkit) para inspeção visual.

## Estrutura
- `src/features/notification/` — modelo, opções (rótulos idênticos ao PDF), schema Zod, 3 etapas e revisão
- `src/features/dengue/` — ficha de Dengue/Chikungunya, independente da COVID
- `src/services/pdf/` — `pdf-engine.ts` (motor comum às fichas), `field-mapper.ts` (dados → operações), `pdf-generator.ts` (pdf-lib), `text-layout.ts` (ajuste/quebra de texto), `coordinate-utils.ts`, `debug-overlay.ts`, `pdf-renderer.ts` (pdf.js)
- `src/services/pdf/templates/covid-2020/coordinates.ts` — **único** lugar com posições da ficha de COVID (normalizadas 0–1, origem no canto superior esquerdo)
- `src/services/diagnostics/` — diagnóstico de erros (logger, captura global, Sentry opcional) — ver [docs/observability.md](docs/observability.md)
- `public/fonts/DejaVuSansCondensed.ttf` — fonte embutida (acentos/cedilha). Para usar Noto Sans, troque `FONT_FILE` em `pdf-fonts.ts`.

## Calibração
Em `npm run dev` aparece o painel de calibração: preencher com dados fictícios, grade 5 % e marcadores com o nome de cada campo no PDF gerado. Ajuste `coordinates.ts`; o painel não existe no build de produção.

## Observações
- O CNS tem 15 dígitos, mas a ficha tem 14 células: o 15º dígito é escrito logo após a última.
- Textos longos: a fonte é reduzida (mín. 6 pt) e, se ainda não couber, cortado com "…" — a revisão avisa quais campos.
- Nome do arquivo: `notificacao-covid-2020.pdf` (sem dados pessoais).
