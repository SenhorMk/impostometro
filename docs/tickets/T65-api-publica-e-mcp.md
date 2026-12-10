# T65 · API pública e servidor MCP para agentes de IA (etapas 1 e 2 do "agentic first")

| Campo | Valor |
|---|---|
| Status | ✅ No ar (PR #73, merge em 10/12/2026). `/api/mcp` testado em produção: initialize, tools/list, simulação da pizzaria e server/discover. Diário: [`../diario/2026-12-10-t65-api-e-mcp.md`](../diario/2026-12-10-t65-api-e-mcp.md) |
| Marco e prioridade | C · P1 (divulgação: o produto passa a ser usado de dentro do ChatGPT, do Claude e de outros agentes) |
| Depende de | T08 (serviço de cálculo), T08b (porte), T10 (busca de códigos), T03 (tabela de alíquotas) |
| Responsável | Agente de API. Mateus aprova no PR |
| Documentação | [`../api-e-mcp.md`](../api-e-mcp.md) |

Como empresário ou contador que usa um assistente de IA, quero perguntar a ele "quanto vou pagar de CBS e IBS numa venda de R$ 1.000 na minha pizzaria em 2027?" e receber a conta da calculadora oficial, com a fonte e a versão, sem abrir o site. Como desenvolvedor, quero uma API documentada para pôr a mesma conta no meu sistema.

## O que foi feito (técnico)

- `site/src/lib/agentes.ts`: 5 funções (`simularTributos`, `compararCenarios`, `consultarAliquotas`, `buscarClassificacaoFiscal`, `consultarLegislacao`) + bloco `transparencia` (versão e commit da calculadora oficial, versão das tabelas, tabela de alíquotas com status e fontes, data, aviso de não oficial, licença). Simulação aceita cidade por nome (sem acento) ou código IBGE, atividade em palavras (dicionário) ou NCM/NBS; registra em `premissas` tudo o que foi assumido. A conta é sempre `lib/motor.ts`.
- `site/src/lib/agentes-ferramentas.ts`: catálogo único (nome, descrição para a IA, JSON Schema) lido pelo MCP e pelo OpenAPI.
- `site/src/lib/agentes-mcp.ts` + `src/app/api/mcp/route.ts`: servidor MCP Streamable HTTP sem estado, escrito à mão (sem dependência), dual-era: `2026-07-28` (`server/discover`, `_meta`, validação de `MCP-Protocol-Version`/`Mcp-Method`/`Mcp-Name`, `resultType`, `ttlMs`/`cacheScope`) e `2025-03-26`…`2025-11-25` (`initialize`). GET/DELETE 405, notificações 202, lote recusado, Origin validada.
- `site/src/lib/agentes-http.ts` + `src/app/api/v1/{simular,comparar,aliquotas,classificacao,legislacao}/route.ts`: API REST com CORS aberto, limite por IP, teto de tamanho, cache de 1 h nas consultas.
- `site/src/lib/agentes-openapi.ts` + `src/app/api/v1/openapi.json/route.ts`: OpenAPI 3.1 gerado do catálogo, estático no build.
- `lib/motor.ts` e `lib/codigos.ts`: só os `import` passaram a caminhos relativos com `.ts` (para rodar nos testes do Node). Nenhuma lógica mudou; `src/motor/` intocado.

## Critérios de aceite

- [x] As 5 ferramentas públicas respondem pela API e pelo MCP a partir do mesmo catálogo.
- [x] Simulação pela API dá os mesmos centavos que o motor do site (teste) e o exemplo da pizzaria em SP dá CBS R$ 62,40 + IBS R$ 0,60.
- [x] Toda resposta traz versão da calculadora oficial e das tabelas, alíquota usada, status, fontes, data e, na simulação, memória de cálculo, redução, artigo da lei, premissas e limitações.
- [x] Item não calculado volta como não calculado com o motivo; comparação sem diferença quando um lado não calculou (testes).
- [x] Entradas inválidas viram erro com código, mensagem e dica (12 casos testados).
- [x] MCP funciona com o cliente oficial `@modelcontextprotocol/sdk` 1.32.2 (initialize, tools/list, tools/call) e com pedidos 2026-07-28 por `curl` no build local.
- [x] Limite por IP (429 + Retry-After), teto de tamanho (413), Origin malformada recusada (403), sem sessão.
- [x] LGPD: nenhuma ferramenta recebe ou grava dado pessoal; nada em banco nem em log; `privacidade.ts` e `VERSAO_TERMOS` sem mudança.
- [x] Custo zero: nenhuma dependência, serviço ou chave nova.
- [x] Lint, testes (`npm test`), tipos e build.
- [x] Documentação: `docs/api-e-mcp.md` (inclui como conectar no Claude e no ChatGPT), AGENTS.md, README, backlog e decisões.
- [ ] Depois do merge: conectar `https://calculareforma.mkautobots.site/api/mcp` no Claude ou no ChatGPT e fazer a pergunta da pizzaria (Mateus ou agente).

## Fora deste ticket (próximas etapas)

MCP autenticado com OAuth e ferramentas privadas (notas, apuração, divergências, importar XML, relatório), portal para desenvolvedores com chaves e métricas, preços da API. Detalhe em [`../api-e-mcp.md`](../api-e-mcp.md#próximas-etapas-não-feitas-agora).
