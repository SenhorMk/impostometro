# 10/12/2026 · T67: conector de IA com login

**Escopo**: etapa 3 da proposta "agentic first" pedida pelo Mateus ("faça o merge e comece a etapa 3"): MCP com OAuth, permissões por ferramenta, isolamento por empresa, auditoria e as ferramentas privadas, com LGPD e aprovação humana para o que grava.

**Fontes**: especificação de autorização do MCP 2026-07-28 (RFC 9728 e 8414); documentação do servidor OAuth 2.1 do Supabase (getting started, consent page, token security: `client_id` no JWT, escopos não limitam o banco, regras RLS com `auth.jwt() ->> 'client_id'`); tipos do `@supabase/auth-js` do repositório (`auth.oauth.getAuthorizationDetails/approveAuthorization/denyAuthorization/listGrants/revokeGrant`).

**Implementação**: ver o ticket [T67](../tickets/T67-conector-ia-com-login.md) e a seção "Conector com login" de [`api-e-mcp.md`](../api-e-mcp.md).

**Comandos e resultados**
- `npm test`: 287 passaram, 0 falharam (9 novos em `agentes-conta.test.ts`, 1 novo em `agentes-mcp.test.ts`).
- `npm run lint`, `npx next typegen && npx tsc --noEmit`, `MODO_ACESSO=previa npm run build`: sem erro; rotas novas `/api/mcp/conta`, `/api/conta/assistentes`, `/oauth/consent`, `/.well-known/oauth-protected-resource(/api/mcp/conta)`.
- `next start` local (Supabase fictício): sem token → 401 + `WWW-Authenticate: Bearer resource_metadata=...`; metadados com `authorization_servers`; token inválido → 401 `invalid_token`; token com `client_id` em `PUT /api/conta/assistentes` → 403; `/api/mcp` público 200; `/ia` e `/oauth/consent` 200.
- Prints de `/ia#conta` (1366 px e iPhone 13) conferidos: `/mnt/project-files/telas-site/conector-conta/`.

**Limitações**
- Não testado de ponta a ponta com um token real: o OAuth Server do Supabase ainda está desligado e a rede da nuvem bloqueia o Supabase. Tela de consentimento e de permissões na conta não foram fotografadas logadas pelo mesmo motivo (localmente aparece "login não ligado", igual ao `/entrar`).
- O token do assistente é um token de conta do Supabase: o SQL fecha o banco, mas a API de login aceitaria, por exemplo, troca de senha com ele. Mitigação: consentimento explícito, aviso para só autorizar assistentes conhecidos, desconexão e auditoria. Fechar de vez exige servidor OAuth próprio (registrado em `api-e-mcp.md`).
- Limite de pedidos na memória de cada instância (como o resto do site).
