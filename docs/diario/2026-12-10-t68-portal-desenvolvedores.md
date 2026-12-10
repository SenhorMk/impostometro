# 10/12/2026 · T68: portal para desenvolvedores

**Escopo**: etapa 4 do "agentic first" pedida pelo Mateus ("faça a 4"): documentação, exemplos, credenciais, métricas de uso e como conectar agentes. Custo R$ 0.

**Implementação**: ver [T68](../tickets/T68-portal-desenvolvedores.md) e a seção "Portal e chaves" de [`api-e-mcp.md`](../api-e-mcp.md).

**Comandos e resultados**
- `npm test`: 293 passaram, 0 falharam (6 novos em `chaves-api.test.ts`).
- lint, typegen + tsc, `MODO_ACESSO=previa npm run build`: OK (`/desenvolvedores` e `/conta/desenvolvedor` estáticas; `/api/conta/chaves` dinâmica).
- `next start` (Supabase fictício): portal 200; `/api/v1/aliquotas` sem chave 200 com `s-maxage`; `X-Api-Key: cr_123` → 401 `CHAVE_INVALIDA`; chave no formato com banco fora do ar → 503 `CHAVES_INDISPONIVEIS`; simular pizzaria = 6.300 centavos.
- Prints conferidos: `/mnt/project-files/telas-site/portal-dev/`.

**Limitações**
- Sem o SQL, criar chave mostra "sendo ligadas" e chave mandada recebe 503; a API sem chave segue igual.
- A tela da conta não foi fotografada logada (o Supabase não é alcançável daqui).
- Limite por chave fica na memória de cada instância (como o resto do site).
- Preço de planos de API: Decisão do T04.
