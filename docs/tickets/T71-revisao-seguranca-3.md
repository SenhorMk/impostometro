# T71 · Revisão de segurança 3: API, conectores de IA, chaves e testes automáticos

| Campo | Valor |
|---|---|
| Status | 🟡 Em PR. Sem SQL novo (a correção de banco entrou no SQL do T67, ainda não aplicado), sem variável. Diário: [`../diario/2026-12-10-t71-revisao-seguranca-3.md`](../diario/2026-12-10-t71-revisao-seguranca-3.md) |
| Marco e prioridade | C · P1 |
| Depende de | T47 (revisão 2), T65, T67, T68, T69 |
| Responsável | Agente. Mateus aprova no PR |

Como dono do site, quero que a API, os conectores de IA e as chaves de API não deixem ninguém (nem um assistente autorizado) fazer o que só eu posso fazer, e que a CI barre automaticamente quem esquecer uma proteção.

## O que foi feito (técnico)

- `usuarioDoPedido` (`site/src/lib/supabase-servidor.ts`) recusa token com `client_id` (OAuth do T67) antes de chamar `auth.getUser`. Fecha `/api/assinatura` (GET/POST/DELETE) e `acessoImportacao` para assistentes; as rotas `/api/conta/*` já recusavam e continuam com a mensagem própria.
- `destinoConhecido` (`agentes-permissoes.ts`) + alerta em `AutorizarAssistente.tsx` quando o `redirect_uri` não é https de Claude/ChatGPT.
- `supabase/migrations/20261210180000_assistentes_ia.sql` (T67, não aplicado): seção 4 recria `registrar_dados_baixados` (recusa assistente) e `minha_conta_tem_senha` (devolve null para assistente). Testado em PGlite.
- `seguranca-varredura.test.ts` e `seguranca-tokens.test.ts` (17 testes). CI: `npm audit` em `site.yml` (gatilho inclui `supabase/migrations/**`), `codeql.yml` novo (CodeQL `security-extended` + `npm audit` semanal).
- Relatório: [`../seguranca.md`](../seguranca.md), seção "Revisão de 10/12/2026". `api-e-mcp.md`: risco da API de login reavaliado pelo código do Supabase Auth.

## Critérios de aceite

- [x] Revisão de API pública, MCP público, MCP com login, chaves de API, pendências/aprovação, XML, limites e RLS, com relatório.
- [x] Token de assistente recusado em toda rota da pessoa, com teste.
- [x] Funções do banco que só a pessoa chama recusam assistente (SQL testado localmente).
- [x] Testes automáticos de segurança no `npm test` e na CI; lint, testes (324), tipos e build passando.
- [ ] CodeQL rodando verde no GitHub (confere no PR).
- [ ] Conferência em produção de `PUT /auth/v1/user` com token de assistente, depois de ligar o OAuth Server.
- [ ] Alerta da tela de autorização visto no navegador com um pedido de autorização real (precisa do OAuth Server ligado).
