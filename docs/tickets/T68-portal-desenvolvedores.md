# T68 · Portal para desenvolvedores: documentação, exemplos, chaves de API e métricas (etapa 4)

| Campo | Valor |
|---|---|
| Status | ✅ Merged (PR #76, 10/12). Precisa de 1 SQL (`20261210200000_chaves_api.sql`, depois do SQL do T67). Diário: [`../diario/2026-12-10-t68-portal-desenvolvedores.md`](../diario/2026-12-10-t68-portal-desenvolvedores.md) |
| Marco e prioridade | C · P2 |
| Depende de | T65 (API e MCP), T67 (`e_assistente_de_ia()` usada nas regras) |
| Responsável | Agente de site. Mateus aprova no PR |

Como desenvolvedor (ERP, planilha, agência, agente de IA), quero uma página com tudo para integrar a CBS/IBS em minutos (exemplos, rotas, limites, como conectar o MCP) e uma chave grátis com limite maior e o meu uso visível.

## O que foi feito (técnico)

- **Página `/desenvolvedores`**: começar em 1 minuto (curl, JavaScript, Python), resposta de exemplo calculada pelo porte no build (`use cache`), tabela de rotas e limites gerada do catálogo (`FERRAMENTAS`, `LIMITES_API`, `LIMITES_COM_CHAVE`), MCP público e com login (Claude Code, `mcp.json` para Cursor/VS Code, descoberta OAuth), chaves e limites, formato de respostas e erros, versões. No sitemap; rodapé e página inicial apontam para cá.
- **Chaves de API**: `chaves-api.ts` (formato `cr_` + 40, sha-256, leitura de `X-Api-Key` ou `Authorization: Bearer`), `chaves-api-servidor.ts` (conferência com memória de 60 s, contagem com `after`), `agentes-acesso.ts` (`controlar`: sem chave = limite por IP como antes; com chave = limite 10x por chave e uso contado; chave errada = 401). Rotas `/api/v1/*` passaram a usar `controlar`. Resposta com chave não entra no cache público (`private`), para contar o uso.
- **Conta → API e integrações** (`/conta/desenvolvedor`, `ChavesApi.tsx`): criar (a chave aparece uma vez), listar, revogar, uso dos últimos 30 dias por dia e por chave, atalho do conector com login. Rota `POST/DELETE /api/conta/chaves` (recusa token de assistente).
- **SQL `20261210200000_chaves_api.sql`**: `chaves_api` (só sha-256, RLS de leitura da própria conta, sem escrita pelo navegador, até 5 ativas), `uso_api_diario` (contagem por dia/rota, 13 meses, limpeza diária por `pg_cron`), `contar_uso_api()` só para o servidor. Token de assistente não lê.
- **OpenAPI**: `securitySchemes` (`X-Api-Key` e bearer) opcionais em todas as operações, resposta 401, link para o portal.
- **LGPD e auditoria**: item `chaves-api` no inventário, "Baixar meus dados" com `chaves_de_api` (sem o resumo), seção "API e chaves" nos termos, `VERSAO_TERMOS` = `2026-12-10.2`; registros `chave_api_criada` / `chave_api_revogada`.

## Critérios de aceite

- [x] Portal com exemplos que rodam, rotas, limites, MCP e chaves; número de exemplo vindo do porte (6.300 centavos, igual à produção).
- [x] Sem chave, nada muda (limite por IP e cache público); chave fora do formato → 401; banco indisponível → 503 (testado com `next start`).
- [x] Chave guardada só como sha-256; aparece uma vez; até 5; revogação vale em até 1 minuto.
- [x] Métricas por dia e por rota na conta, sem conteúdo nem IP.
- [x] Lint, 293 testes, tipos, build; prints em `/mnt/project-files/telas-site/portal-dev/` (1366 px e iPhone 13, sem rolagem lateral da página).
- [ ] SQL aplicado no Supabase (Mateus, no pedido final).
- [ ] Criar uma chave de verdade e ver o uso na conta depois do SQL.
