# 06/12/2026: painel do mês na conta (T59)

Pedido do Mateus (06/12): "se já tem uma dashboard para fazer a organização dos dados? dos números e notas". Ticket: [`../tickets/T59-painel-do-mes.md`](../tickets/T59-painel-do-mes.md). PR: https://github.com/SenhorMk/impostometro/pull/64.

## Escopo e fronteira

- Feito: seção `/conta/painel` com números do mês comparados ao anterior, gráfico mês a mês, produtos que mais pesam, o que ficou de fora, transparência e planilha do mês.
- Não mexe em `src/motor/`, alíquotas, atividades, cobrança nem banco. Sem SQL novo.
- Fora, de propósito: várias empresas, NFS-e e foto da nota (tickets próprios em paralelo); comparação com o imposto de hoje (T31); créditos (T26).

## Decisão principal

A ideia inicial era uma tabela nova com os números de cada nota. Ao ler o código, o histórico (`calculos.detalhe`) já guarda tudo o que o painel precisa, por nota e por item, sem cliente final. Por isso o painel só lê e soma no navegador: nenhum dado novo, nenhuma migração para o Mateus rodar, mesma RLS. O custo é ler o resultado completo de cada importação (até alguns MB); a leitura fica limitada aos 13 meses mais recentes, 5 cálculos por vez, com contador na tela.

## Fontes e skills

- Código existente: `historico.ts` (T18/T43), `lote.ts` (T17), `relatorio.ts` (`Cobertura`, T27), `premissas.ts` (T35), `planilha.ts` (`celula`).
- Skill `dataviz`: forma (barras empilhadas, 2 séries), legenda, dica, tabela equivalente, área de toque maior que a barra. Paleta validada com `validate_palette.js` sobre o fundo `#faf9f5`: CBS `#1a7a4c`, IBS `#b8860b` (todos os testes PASS; a primeira tentativa com `#1f6b47` falhou no croma).

## Comandos e resultados

| Comando | Resultado |
|---|---|
| `npm run lint` | sem erros |
| `npm test` | 192 testes, 192 passaram (10 novos em `painel.test.ts`) |
| `npx next typegen && npx tsc --noEmit` | sem erros |
| `npm run build` | compilou; `/conta/painel` estática |

## Teste no navegador: o que foi real e o que foi simulado

| Parte | Real ou simulado |
|---|---|
| Números das notas | **Reais do porte**: 4 meses (jan a abr/2027), 6 a 12 notas por mês, 5 produtos, calculados com `calcularLote` (inclui arroz com redução de 100% e refrigerante que a calculadora recusa por falta do Imposto Seletivo) |
| Login e banco | **Simulados**: sessão falsa no navegador e respostas do Supabase interceptadas no Playwright (`perfis`, `calculos` lista e `id, detalhe`) |
| Telas | 1366 px e iPhone 13 (390 px), sem rolagem lateral; dica do gráfico e toque na barra trocando o mês conferidos |

Prints: `/mnt/project-files/telas-site/t59/`.

Achado durante o teste: a primeira massa de teste gerou chaves iguais por arredondamento de número grande, e o painel mostrou 1 nota por mês. Era a regra de "sem repetição" funcionando; a massa foi corrigida.

## Limitações

- Não conferido com conta real em produção (precisa de uma conta com importações guardadas).
- Importações muito grandes (guardadas só com totais) não entram por nota; aparecem listadas com o total.
- As notas fora de cada importação são registradas por lote, sem data: a tela mostra cada importação que trouxe notas do mês, não cada nota fora no seu mês.
