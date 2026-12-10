# 10/12/2026 · T69: agentic completo (pendências, conciliação, aprovação humana)

**Pedido**: Mateus autorizou o merge do PR #76 e pediu a etapa 5 da proposta "agentic first": acompanhamento de pendências, conciliação fiscal, identificação de divergências e fluxos com aprovação humana para ações sensíveis.

## Escopo
- Divergências já existiam (T67). A etapa 5 juntou tudo numa lista de pendências, criou a conciliação (destaque da nota × porte) e um fluxo em que o assistente pede e a pessoa aprova no site.

## Fontes
- Leiaute da NF-e (NT 2025.002, grupo `gIBSCBS` com `gCBS/vCBS` e `vIBS`; os mesmos nomes que a calculadora oficial devolve, lidos em `lote.ts`).
- NFS-e nacional: `IBSCBS/totCIBS/gCBS/vCBS` e `IBSCBS/totCIBS/gIBS/vIBSTot` (documentação técnica da NFS-e, NT 004/009 SE/CGNFS-e; buscadorncm.com.br/nfse/tags-xml).
- Nada em `src/motor/` mudou.

## Implementação
Ver o ticket [`T69`](../tickets/T69-agentic-completo.md). Arquivos novos: `conciliacao.ts`, `aprovacoes.ts`, `conciliacao.test.ts`, rotas `/api/conta/pendencias` e `/api/conta/aprovacoes`, tela `PendenciasEAprovacoes.tsx` em `/conta/pendencias`, SQL `20261210220000_aprovacoes_assistente.sql`.

## Comandos e resultados
- `npm test`: 300 passam, 0 falham (7 novos).
- `npm run lint`, `npx tsc --noEmit`: limpos. `npm run build`: ok (`/conta/pendencias` estática; rotas de API dinâmicas).
- `next start`: `/api/conta/pendencias` sem token 401, com token de assistente 403; `/api/conta/aprovacoes` com token de assistente 403.
- Prints com dados simulados (Supabase interceptado no Playwright): `telas-site/pendencias/celular.png` e `computador.png`.

## Limitações
- Notas guardadas antes do T69 não têm o destaque: aparecem como "sem destaque" até serem importadas de novo.
- A comparação só começa com notas de 2027; até lá, a conciliação mostra o que as notas de 2026 destacaram, sem comparar.
- Aprovar e ver a ação acontecer de verdade depende do SQL no Supabase (pedido final do Mateus).
