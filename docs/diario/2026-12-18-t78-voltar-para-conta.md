# 18/12/2026: T78, caminho de volta para a conta e importações guardadas

## Escopo

O Mateus, logado e importando as notas de demonstração, não achou como voltar ao perfil, não viu que o resultado já estava no histórico e, ao sair e entrar de novo em `/importar`, caiu no mesmo resultado antigo. Detalhes técnicos no [ticket T78](../tickets/T78-voltar-para-conta-e-importacoes.md).

## Skills e fontes

Documentação local do Next.js 16: `node_modules/next/dist/docs/01-app/02-guides/preserving-ui-state.md` (o Next guarda até 3 páginas como estavam, com `<Activity>`) e `03-api-reference/04-functions/use-router.md` (`bfcacheId`). Foi isso que explicou o "volta na mesma página das notas".

## Comandos e resultados

- `npm run lint`: sem erro.
- `npx next typegen && npx tsc --noEmit`: sem erro.
- `npm test`: 340 passam, 0 falham.
- `npm run build`: ok.
- Playwright em `next start` (1366 px e Pixel 7), Supabase simulado no navegador (e-mail `teste@exemplo.com`, 2 empresas fictícias) e o `mercado-2027-01.zip` da demonstração: abre o histórico, vai para `/importar` (faixa "Voltar para Histórico" e lista de importações), calcula 17 notas (R$ 359,49, igual ao roteiro), vê "Guardado no histórico de Mercado Bom Preço", clica "Ver no histórico" (cálculo aberto) e entra de novo em `/importar` pela conta (página limpa). Sem erro no console. Prints em `telas-site/voltar-para-conta/` nos arquivos do projeto.

## Limitações

- A faixa "Voltar para..." lembra a última seção só na mesma aba (`sessionStorage`); numa aba nova leva à Visão geral.
- O botão voltar do navegador continua mostrando o resultado que estava na tela (de propósito); só entrar por um link começa do zero.

## PR

[PR #93](https://github.com/SenhorMk/impostometro/pull/93)
