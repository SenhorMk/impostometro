# Artigo sobre ajuste fiscal — 10/12/2026

Pedido do dono: pesquisar portais jornalísticos e publicar no Calcula Reforma (`calculareforma.mkautobots.site`). Conteúdo inserido no catálogo editorial existente, com título, descrição, data, fontes por seção e chamada padrão para a calculadora. Índice, página inicial e sitemap derivam desse catálogo.

Fontes consultadas: Reuters/UOL (10/12, 08h30), SBT News (10/12, 15h54), Agência Câmara (09/12) e Agência Senado (10/12, 01h37). URLs no objeto FONTES em `site/src/dados/conteudo.ts`. A apuração diferencia a aprovação do PL de arrecadação na Câmara da aprovação da PEC de gastos no Senado. O trecho sobre compensação é identificado como conteúdo do relatório anterior à votação, sem afirmar vigência ou texto final.

Mudanças: artigo em `site/src/dados/conteudo.ts`; rótulo acessível de fontes alterado para “Fontes consultadas”, pois agora inclui veículos jornalísticos. Motor, tabelas de alíquotas e banco não mudam. Revisão contábil permanece pendente no aviso existente. Nenhuma cotação ou cálculo tributário manual adicionado.

Skills: navegação para confirmar o domínio e Vercel deployments-cicd para acompanhar a publicação. Publicação expressamente autorizada no pedido; não há necessidade de nova autorização conversacional.

Verificações locais aprovadas: `npm run lint`, `npm test` (307 testes), `npx next typegen`, `npx tsc --noEmit`, `npm run build` (139 páginas, incluindo o novo artigo) e `git diff --check`. Catálogo conferido: slugs únicos e todas as referências de fontes resolvidas. Publicação e inspeção visual de produção em andamento.
