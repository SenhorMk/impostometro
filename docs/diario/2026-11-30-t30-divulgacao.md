# 30/11/2026 · T30: plano de divulgação orgânica e quatro artigos

## Escopo

Pedido do Mateus: plano para vender só com conteúdo orgânico (R$ 0), com lançamento hoje ou amanhã. Entregas: plano de 2 semanas ([documento](https://claude.ai/artifact/XCHsQ8An3iaojZpshSKRN5), resumo em `docs/divulgacao-organica.md`) e quatro artigos SEO no site.

## Fontes e pesquisa

- MicroConf, "Engineering as Marketing"; Superframeworks, "How to Get Your First 10 SaaS Customers"; Stackmatix, "TikTok for Startups" (lidas em 30/11). Estatísticas sem fonte dessas páginas não foram usadas.
- Lei: leitura da LC 214/2025 registrada em `docs/guarda-de-historico.md` (PR #41). O Planalto não abriu pela rede do agente nesta sessão (proxy 403 e página truncada no art. 36), então os artigos da lei **não foram reconferidos aqui**.

## Implementação

- `site/src/dados/conteudo.ts`: artigos `guardar-historico-reforma-tributaria`, `como-se-preparar-para-2027`, `credito-de-cbs-e-ibs` e `o-que-e-cbs`. Rotas e sitemap saem automaticamente de `ARTIGOS`.
- `site/src/app/artigos/page.tsx`: descrição do índice sem a contagem "cinco".
- Docs: `conteudo.md`, `divulgacao-organica.md`, T30, backlog, índices.

## Comandos e resultados

- `npm run lint && npx next typegen && npx tsc --noEmit`: sem erros.
- `npm test`: 100 de 100.
- `npm run build`: compilou; as novas rotas são geradas como estáticas.
- Navegador (Playwright, `next start`): as duas páginas conferidas respondem 200 com título próprio em 390 px e 1366 px; índice com 9 guias; sem rolagem horizontal. Telas em `/mnt/project-files/telas-site/t30-artigos/`.

## Limitações

- Revisão contábil pendente, principalmente dos trechos com artigo de lei.
- Não conferido em produção (depende de merge e deploy).
- Metas do plano (300 cálculos, 30 contas, 3 assinantes em 14 dias) são suposições sem base histórica.
