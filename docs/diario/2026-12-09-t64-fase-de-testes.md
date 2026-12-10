# Entrega T64 · Fase de testes: conta logada usa tudo grátis (09/12/2026)

## Escopo

Pedido do Mateus (09/12): deixar a assinatura em pausa e permitir que qualquer pessoa que crie conta e entre use todas as funções, para aumentar o número de testadores (contadores prospectados e comunidades). Menos passos manuais possível. Ticket: [T64](../tickets/T64-fase-de-testes-tudo-liberado.md).

## Implementação

- Reaproveita `MODO_ACESSO=previa`, que **já está na Vercel** (conferido pelo conector da Vercel em 09/12, sem ler valores secretos): nada para o Mateus mudar. O merge publica.
- Situação nova `teste` em `decidirImportacao` (conta logada no modo `previa` → 500 notas). Visitante segue com 20.
- `faseDeTestes` em `/api/acesso` e nas páginas do servidor esconde preço e checkout; textos neutros onde a página é do navegador (resultado da simulação).
- O menu da conta passa a dizer "Plano e cobranças".

## Fontes e skills

- Matriz e regras do T37 (`docs/acesso.md`), padrão de leitura de variável no build já usado em `/contato` e `/privacidade`.

## Comandos e resultados

- `npm test`: 252 passando (novos: matriz da fase de testes, `faseDeTestes` por modo, conta logada × token inventado com Supabase simulado).
- `npm run lint`, `npx next typegen && npx tsc --noEmit`, `MODO_ACESSO=previa npm run build`: sem erros.
- Navegador (Playwright, Chromium, build local com `MODO_ACESSO=previa`), 1366 px e iPhone 13: planos da página inicial, `/importar` sem conta e com conta (resposta de `/api/acesso` simulada como `teste`), fim da demonstração. Prints em `/mnt/project-files/telas-site/fase-de-testes/`.

## Limitações

- As telas da conta (Visão geral, Plano) não foram fotografadas logadas: precisam do Supabase. A lógica que elas usam vem de `/api/acesso`, coberta pelos testes.
- Falta conferir em produção com uma conta de teste depois do merge.
