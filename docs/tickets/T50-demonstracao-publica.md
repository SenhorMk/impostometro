# T50 · Mostrar um mês fictício no painel (demonstração pública)

| Campo | Valor |
|---|---|
| Status | 🟡 Em PR (06/12/2026); falta conferir no ar depois do merge |
| Marco e prioridade | A · P1 |
| Depende de | T16, T17, T27, T34 e T35 |
| Origem | Planejador (02/12/2026), cópia no Google Drive do Mateus; trazido para o repositório nesta entrega |

Como empresário que já calculou uma venda, quero ver o que muda ao conferir várias notas e o que recebo para discutir com meu contador.

**Entrega e fronteira.** Rota pública `/demonstracao`. Usa só notas fictícias controladas em `site/src/lib/exemplos-nfe/demonstracao.ts` (empresa, CNPJ `00.000.000/0001-91` e chaves inventados). Reusa leitura, preparo e cálculo do lote (`nfe.ts`, `preparo.ts`, `lote.ts`) e a tela `ResultadoLote.tsx`. Pedido e junção do lote foram extraídos para `site/src/lib/lote-pedidos.ts`, usado pelo importador e pela demonstração (mesmo caminho).

## Critérios de aceite

- [x] A visita anônima, em navegador limpo, abre a demo sem conta, banco, histórico ou gateway. Aviso "Empresa fictícia · dados de demonstração" no topo, no PDF (empresa e primeiro aviso) e no nome da planilha. Com sessão aberta o resultado é o mesmo (página estática, sem sessão).
- [x] Período e notas suportadas explícitos (NF-e e NFC-e de venda, janeiro de 2027). Mostra arquivos enviados, notas lidas, incluídas e as de fora com o motivo (uma repetida e uma cancelada). Sem extrapolar para mês completo: o texto de cobertura é o mesmo do importador.
- [x] Totais recalculados das fixtures pelo pipeline real. Conferido centavo a centavo: os mesmos XMLs enviados em `/importar` (prévia, `/api/calcular-lote`) deram R$ 18,59 (CBS R$ 18,45, IBS R$ 0,14, base R$ 2.016,92), igual à demonstração. Item sem NCM aparece como não calculado, com o motivo. Versões, fontes e memória de cálculo aparecem como no importador. Nenhuma constante substitui valor tributário.
- [x] Modo de leitura: não salva na conta, não mexe no histórico, não oferece cobrança e não conta `relatorio` nem `importacao_resultado` no funil.
- [x] 200 por URL direta (página estática, `use cache`); sem rolagem horizontal em 360, 390 e 1366 px; botões nativos (teclado). Leva de volta à calculadora e à lista de espera.
- [x] Indexação: `noindex` e fora do sitemap até a revisão do T52.

**Mudança junto (preparo):** nota cancelada ou denegada enviada junto agora preenche o número dela na sequência e não é mais contada como "nota faltando" (antes a demonstração, e qualquer mês com cancelamento, aparecia como "cobertura parcial" sem motivo real). `site/src/lib/preparo.ts`.

Evidências: [`../diario/2026-12-06-t50-t51-video.md`](../diario/2026-12-06-t50-t51-video.md). Capturas: `telas-site/t50/` nos arquivos do projeto.
