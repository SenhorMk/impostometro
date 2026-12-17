# 17/12/2026: T77, ferramentas à vista no site e na conta

## Escopo

Pedido do Mateus: as funções novas (2026 x 2027, crédito do estoque, crédito x fornecedor, teste do CNPJ, checklist) estavam escondidas dentro de guias, e o site parecia um blog. Objetivo: deixar as ferramentas visíveis na página inicial, no menu e dentro da conta, com um visual mais dinâmico. Detalhes técnicos no [ticket T77](../tickets/T77-ferramentas-visiveis.md).

## Skills e fontes

Documentação local do Next.js 16 (`node_modules/next/dist/docs/`) para rotas dinâmicas com `generateStaticParams` e `PageProps`. Estilo e movimento seguem o que já existe em `globals.css` (bordas "documento", `animation-timeline: view()`, respeito a `prefers-reduced-motion`).

## Comandos e resultados

- `npm run lint`: sem erro.
- `npx next typegen && npx tsc --noEmit`: sem erro.
- `npm test`: todos passam.
- `npm run build`: ok; `/ferramentas` e as 6 páginas `/ferramentas/[slug]` saem estáticas.
- Playwright em `next start` (1366 px, iPhone 13 e 360 px). A conta foi testada com Supabase simulado no navegador (rotas interceptadas, e-mail `teste@exemplo.com`, empresa fictícia), sem dado real. O cabeçalho do celular estourava a largura com "Menu" escrito; ficou só o ícone abaixo de 640 px. Prints em `telas-site/ferramentas/` nos arquivos do projeto.

## Limitações

- Etiqueta "Novo" é manual (`novo: true` no catálogo): tirar quando deixar de ser novidade.
- As páginas próprias e os guias mostram a mesma ferramenta; cada uma tem título e descrição próprios para o Google.

## PR

[PR #92](https://github.com/SenhorMk/impostometro/pull/92)
