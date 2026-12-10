# T69 · Agentic completo: pendências, conciliação e aprovação humana (etapa 5)

| Campo | Valor |
|---|---|
| Status | 🟡 Código em PR. Precisa de 1 SQL (`20261210220000_aprovacoes_assistente.sql`, depois dos SQLs do T67 e do T68). Diário: [`../diario/2026-12-10-t69-agentic-completo.md`](../diario/2026-12-10-t69-agentic-completo.md) |
| Marco e prioridade | C · P2 |
| Depende de | T67 (conector com login), T59 (painel), T25/T34 (leitura das notas) |
| Responsável | Agente de site. Mateus aprova no PR |

Como empresário (ou contador) com o assistente de IA ligado à conta, quero perguntar "o que eu preciso resolver?", saber se o imposto destacado nas minhas notas bate com o calculado e deixar o assistente preparar mudanças na conta, que só acontecem quando eu aprovar no site.

## O que foi feito (técnico)

- **Conciliação** (`site/src/lib/conciliacao.ts`, puro): compara, item a item, a CBS e o IBS que a **nota destacou** com o que o **porte calculou**. Destaque lido do XML em `nfe.ts` (`ItemNota.destacado`): NF-e/NFC-e `det/imposto/IBSCBS/gIBSCBS/gCBS/vCBS` e `.../gIBSCBS/vIBS`; NFS-e nacional `infNFSe/IBSCBS/totCIBS/gCBS/vCBS` e `.../totCIBS/gIBS/vIBSTot` (caminhos conferidos no leiaute da NFS-e, NT 004/009 SE/CGNFS-e). Sem os dois valores = sem destaque (nunca vira zero). Tolerância de 1 centavo por item e tributo. Notas de 2026 (alíquotas de teste) não são comparadas: o site simula 2027 para elas. Notas guardadas antes do T69 não têm o destaque (precisam ser importadas de novo).
- **Ferramenta `conciliar_notas`**: com as notas guardadas (empresa e período) ou com XMLs mandados na conversa (nada é guardado).
- **Ferramenta `acompanhar_pendencias`** e tela **Minha conta → Pendências e aprovações** (`/conta/pendencias`): uma lista única, por empresa e por prioridade (pedidos esperando aprovação e imposto destacado diferente = alta; itens não calculados, classificação não confirmada, alíquota antiga, numeração com falta e **mês fechado sem nota** = conferir; o resto = informação). Sem período, os 3 últimos meses. Montada na hora a partir do histórico (reaproveita `achadosDaCarga`, extraído de `identificar_divergencias`): o que a pessoa resolve some sozinho. A tela usa a mesma função pela rota `GET /api/conta/pendencias` (sessão do site; token de assistente recusado).
- **Aprovação humana** (`aprovacoes.ts`, `pedir_aprovacao`, `ver_aprovacoes`): o assistente cria um pedido (`guardar_importacao` com os XMLs e a empresa, ou `apagar_calculo` com o `calculoId`); o servidor grava o pedido com o dono fixo; a pessoa clica **Aprovar** ou **Recusar** na tela; a rota `POST /api/conta/aprovacoes` (recusa token de assistente) marca a decisão **antes** de executar (só um clique vale), apaga os dados do pedido e faz a ação com a chave secreta e `usuario_id` fixo (colunas do histórico conferidas de novo). Se a ação falhar, o pedido fica "falhou" com o motivo e nada muda. Pedido vence em 7 dias; até 20 esperando por conta.
- `importar_xml` com `guardar: true` e "pode guardar" desligado agora sugere `pedir_aprovacao`.
- **Permissões**: 4 ferramentas novas em `agentes-permissoes.ts` (aparecem sozinhas na tela de assistentes e no consentimento), ligadas por padrão (só leem ou só pedem).
- **SQL `20261210220000_aprovacoes_assistente.sql`**: tabela `aprovacoes_assistente` (RLS de leitura da própria conta, inclusive pelo assistente dela; escrita só pelo servidor; `on delete cascade` na conta e na empresa), gatilho de até 20 pendentes, limpeza diária (vencidos perdem os dados; tudo sai em 90 dias).
- **LGPD e auditoria**: item `aprovacoes-assistente` em `privacidade.ts`, "Baixar meus dados" com `pedidos_de_aprovacao_do_assistente` (sem os dados da ação), termos atualizados, `VERSAO_TERMOS` = `2026-12-10.3`; registros `aprovacao_aprovada` / `aprovacao_recusada`.

## Critérios de aceite

- [x] Conciliação: destaque igual ao calculado confere; 5 centavos a mais na nota aparece como diferença (−5 = calculado − destacado); 2026 não comparado; sem destaque não vira zero (testes `conciliacao.test.ts`).
- [x] Pedido de aprovação não muda a conta; vence; ação desconhecida e cálculo de outra conta recusados (testes).
- [x] Pendências juntam pedidos esperando, diferenças e mês sem nota, com prioridade (testes).
- [x] Token de assistente recebe 403 nas rotas de pendências e de decidir (testado com `next start`).
- [x] Lint, 300 testes, tipos, build; prints da tela em `/mnt/project-files/telas-site/pendencias/` (iPhone 13 sem rolagem lateral; dados simulados).
- [ ] SQL aplicado no Supabase (Mateus, no pedido final).
- [ ] Teste real: no Claude, pedir para guardar uma nota com "pode guardar" desligado, aprovar no site e ver no histórico.
