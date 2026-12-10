# 10/12/2026 · T71: Revisão de segurança 3

**Pedido**: "busque uma skill que te ensine a fazer testes de segurança, falha, bugs, etc. para deixarmos o app blindado!"

## Escopo
- Achar uma skill de testes de segurança e usá-la numa revisão severa do que entrou depois da revisão 2: API pública `/api/v1`, MCP público `/api/mcp`, MCP com login `/api/mcp/conta` (OAuth do Supabase), chaves de API, pendências e aprovação humana, XML, limites de pedidos e RLS.
- Pôr testes automáticos de segurança na CI.

## Skills e fontes
- Catálogo de skills do Mateus (busca por "security review", "penetration testing", "OWASP", "vulnerability", "security testing", "threat model"): nenhuma encontrada.
- Usadas como roteiro: skill pública `security-best-practices` do catálogo [`openai/skills`](https://github.com/openai/skills/tree/main/skills/.curated/security-best-practices) (lida, não instalada) e a OWASP ASVS. Proposta uma skill do próprio projeto com o checklist desta revisão (fica salva só se o Mateus aceitar o cartão).
- Supabase: guia "Token Security and Row Level Security" do OAuth Server, guia "Password security" e o código do Supabase Auth (`internal/api/api.go` e `user.go`, branch master) para saber o que um token de cliente OAuth consegue fazer na API de login.
- Security Advisor do Supabase de produção (só leitura, 10/12).

## Implementação
Ver o ticket [T71](../tickets/T71-revisao-seguranca-3.md) e o relatório em [`../seguranca.md`](../seguranca.md). Nada em `src/motor/` mudou.

## Comandos e resultados
- `npm test`: 324 passaram, 0 falharam (17 novos de segurança).
- `npm run lint`, `npx next typegen && npx tsc --noEmit`, `npm run build`: OK.
- `npm audit --omit=dev`: 0 falhas.
- SQLs de `supabase/migrations` num Postgres local (PGlite, com stubs de `auth` e `cron`): com token de assistente, `delete from calculos` = 0 linhas, `insert into chaves_api` = permission denied, `registrar_dados_baixados()` recusado, `minha_conta_tem_senha()` = null; com a sessão da pessoa, as duas funções funcionam.
- Histórico do git procurado por chaves com cara de real (Asaas, Supabase, Resend, JWT): nada.

## Limitações
- A tela de autorização com o alerta não foi vista no navegador: ela só abre com um pedido de autorização real do Supabase, e o OAuth Server ainda não está ligado.
- O comportamento da API de login do Supabase com token de assistente foi conferido no código-fonte do Supabase Auth, não em produção. Fica a conferência depois de ligar o OAuth.
- Não houve ataque contra a produção nesta revisão (o container não alcança o domínio nem o Supabase).
