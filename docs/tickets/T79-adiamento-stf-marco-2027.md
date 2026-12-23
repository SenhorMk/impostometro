# T79 · Cobrança da CBS, do IBS e do Imposto Seletivo adiada para 01/03/2027 (STF)

| Campo | Valor |
|---|---|
| Status | 🟡 Em PR. Sem SQL, sem variável, **sem mudança no porte** (`src/motor/` intocado). Diário: [`../diario/2026-12-23-t79-adiamento-stf.md`](../diario/2026-12-23-t79-adiamento-stf.md) |
| Marco e prioridade | A · P0 (dado errado no site) |
| Depende de | T19 (alíquotas), T69 (conciliação), T70 (Imposto Seletivo) |
| Responsável | Agente de site. Mateus aprova no PR |

Como empresário, quero que o site diga a data certa em que a CBS e o IBS começam a ser cobrados, e que a simulação use essa data.

## Origem

22/12/2026, Mateus: "houve atualizações sobre a reforma, STF e talz de uma o olhada nas notícias e veja oq ta rolando pra atualizar o site".

## O que aconteceu (fontes)

- 21/12/2026: o ministro Dias Toffoli homologou, nas ADIs 8.053 e 8.071, um acordo entre União, Comitê Gestor do IBS e entidades empresariais. A cobrança da CBS, das novas alíquotas do IBS e do Imposto Seletivo começa em **01/03/2027**, "em caráter excepcional e improrrogável". Em janeiro e fevereiro de 2027 vale o regime de 31/12/2026 (PIS/Cofins, IPI, IOF-Seguros, ICMS, ISS).
- 21/12/2026: o ministro Flávio Dino pediu destaque; o caso vai ao plenário presencial, sem data. A decisão de Toffoli segue valendo.
- Fontes: Rota da Jurisprudência (22/12), Gazeta do Povo (21/12), InfoMoney (21/12). **Suposição:** não lemos a decisão original no portal do STF (bloqueado no ambiente).

## O que foi feito (técnico)

- `lib/calendario.ts` (novo): `INICIO_COBRANCA = "2027-03-01"`, `INICIO_COBRANCA_TEXTO` e `AVISO_ADIAMENTO`. Único lugar com a data.
- `lib/motor.ts` (`dataDoCalculo`): datas antes de 01/03/2027 (e "hoje" em 2026) viram 01/03/2027. `lib/imposto-seletivo.ts` igual.
- `dados/aliquotas.json`: período de 2027 com `vigenciaInicio` 2027-03-01, `explicacao.adiamento`, `versaoTabela` 2026-12-23. Alíquotas iguais (CBS 10,4%, IBS 0,05% + 0,05%).
- `lib/conciliacao.ts`: `INICIO_COMPARACAO = INICIO_COBRANCA`. Notas de janeiro e fevereiro de 2027 entram como "ano de teste" e não são comparadas. Teste novo em `conciliacao.test.ts`.
- Datas padrão em `exemplos.ts`, `imposto-seletivo-lista.ts`, `Comparar2026x2027.tsx`, `Importador.tsx`, `aliquotas.ts`, `ajuda.ts` usam `INICIO_COBRANCA`.
- Textos: página inicial (selo, frase, aviso "Atualização", pergunta "A cobrança foi adiada?"), aviso no resultado da simulação, `/imposto-2027/[atividade]`, `/imposto-seletivo` (era 02/02/2027), ajuda, guias (`o-que-muda-em-2027` ganhou a seção "Atualização de 21/12/2026"), checklist, descrições da API/MCP.

## O que ficou igual, de propósito

- `src/motor/` (regra 2 do AGENTS.md): a mensagem da Receita sobre "fato gerador a partir de 01/01/2027" continua como na oficial.
- CNPJ e nota da pessoa física (Decreto 13.075/2026), Simples (Resolução CGSN 196), MEI com 2 empregados (LC 238) e CIB: as notícias não dizem que essas datas mudaram. **Suposição:** continuam em 01/01/2027 até sair norma dizendo o contrário.
- "As contas abrem em janeiro de 2027": é a data do produto, não da lei.

## Se o plenário do STF mudar

Trocar `INICIO_COBRANCA` em `lib/calendario.ts` e `vigenciaInicio` em `aliquotas.json`, e revisar os textos que citam o STF (`grep -rn "STF" site/src`).

## Critérios de aceite

- [x] Simulação sem data ou com data antes de 01/03/2027 usa 01/03/2027.
- [x] Nenhum texto do site diz que a CBS/IBS/Seletivo começa em janeiro ou fevereiro de 2027.
- [x] Página inicial explica o adiamento, cita o STF e diz que o plenário ainda vai julgar.
- [x] `src/motor/` sem mudança; alíquotas sem mudança.
- [x] Lint, testes (340), tipos e build passam; página inicial vista em 1366 px e 390 px.
- [ ] Mateus aprovar no PR.
