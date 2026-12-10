# Entrega T66 · Conector de IA evidente no site (10/12/2026)

## Escopo

Pedido do Mateus depois do merge do T65: "deixe isso evidente no site para todos saberem que existe". Ticket: [T66](../tickets/T66-conector-ia-visivel-no-site.md).

## Implementação

Página `/ia`, selo "Novo" e seção `#ia` na página inicial, "Usar com IA" no menu, dois links no rodapé, guia `/ajuda/ia` e uma pergunta frequente. Endereço do conector em `ENDERECO_MCP` (`lib/config.ts`). Detalhes no ticket.

## Fontes

Passo a passo do Claude e do ChatGPT: os mesmos de [`../api-e-mcp.md`](../api-e-mcp.md) (central de ajuda do Claude e da OpenAI, lidas em 10/12).

## Comandos e resultados

- `npm test` 277 passando; `npm run lint`, `npx next typegen && npx tsc --noEmit`, `MODO_ACESSO=previa npm run build` sem erros (`/ia` e `/ajuda/ia` estáticas).
- Playwright (Chromium, build local): `/ia`, página inicial (topo e seção) e `/ajuda/ia` em 1366 px e iPhone 13. Botão Copiar conferido: a área de transferência recebeu `https://calculareforma.mkautobots.site/api/mcp`. Prints em `/mnt/project-files/telas-site/conector-ia/`.

## Limitações

- O guia `/ajuda/ia` ainda não tem print das telas do Claude e do ChatGPT (são de terceiros e mudam com frequência).
- Falta conferir em produção depois do merge.
