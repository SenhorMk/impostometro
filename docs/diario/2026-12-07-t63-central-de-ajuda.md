# 07/12/2026 · T63: central de ajuda (`/ajuda`)

## Escopo

Depois de convidar 10 contadores para testar, o Mateus pediu "um help para quem não sabe usar, uma documentaçãozinha". Leitura escolhida: uma página no próprio site, com um guia curto por função, prints reais, perguntas frequentes e como dar opinião, ligada nos pontos onde a pessoa trava. Ticket: [T63](../tickets/T63-central-de-ajuda.md).

## Fontes

- O próprio código: nomes de botões e seções lidos de `Calculadora.tsx`, `LerFotoNota.tsx`, `Importador.tsx`, `ResultadoLote.tsx`, `Entrar.tsx`, `PainelConta.tsx`, `PainelMes.tsx`, `Historico.tsx`, `EmpresaConta.tsx`, `PrivacidadeConta.tsx`, `TesteCnpj.tsx`.
- Limites e regras: `docs/acesso.md` (prévia de 20 notas), `src/dados/conteudo.ts` (Simples Nacional, CNPJ 2027), página `/importar` (o que a importação cobre).
- Público e tom: memória do projeto (contadores e pessoas que vão precisar de CNPJ em 2027).

## Implementação

- `site/src/dados/ajuda.ts`: 10 guias e 10 perguntas, em linguagem simples.
- `site/src/app/ajuda/page.tsx`: dois caminhos de entrada, índice, guias com passos numerados e prints (ao lado no computador, dois por linha no celular), perguntas em `<details>` com `FAQPage`, bloco "Como dar sua opinião" com `CONTATO_EMAIL`.
- `site/src/components/ajuda/AbrirPergunta.tsx`: abre a pergunta do link (`/ajuda#senha`).
- Links: cabeçalho, rodapé, calculadora, foto, `/importar`, classificação na importação, menu da conta, painel vazio, histórico vazio, tela de entrar, `/contato`. Sitemap com `/ajuda`.
- `site/public/ajuda/*.webp`: 18 prints (~1,3 MB).

## Comandos e resultados

- `npm run lint`: sem erros. `npx next typegen && npx tsc --noEmit`: sem erros. `npm test`: 248 passaram, 0 falharam. `npm run build`: compilou; `/ajuda` estática.
- Navegador (Playwright, Chromium, build de produção): 1366 px e 390 px, sem rolagem lateral, sem erro de página; `/ajuda#senha` abre a pergunta; link da ajuda presente em `/importar` e no cabeçalho. Prints em `/mnt/project-files/telas-site/ajuda/`.
- Porte, dourados e dicionário: não rodados, porque `src/motor/`, alíquotas e atividades não mudaram.

## Prints: o que é real e o que é simulado

| Tela | Origem |
|---|---|
| Simulação, foto (abrir), importação, relatório, teste do CNPJ | site local, notas fictícias `notas-ficticias-mercadinho.zip`, `MODO_ACESSO=previa` |
| Foto (conferir) | print do T60 com DANFE fictício |
| Entrar, visão geral, empresas, histórico, privacidade, painel | prints dos testes do T13/T45/T59/T62 com Supabase simulado e contas fictícias. O print de privacidade é do T45 (menu da conta antes de "Painel" e "Empresas"); o conteúdo da seção é o mesmo |

## Limitações

- Sem teste em aparelho físico; só emulação.
- O e-mail da seção de opinião é o de `CONTATO_EMAIL` na Vercel, lido no build (como o `/contato`).
- Quando a assinatura abrir, atualizar o guia de importação e "Quanto custa?".
- Revisão do texto pelo Mateus pendente.

## PR

https://github.com/SenhorMk/impostometro/pull/69

## Segunda versão (10/12/2026)

Pedido do Mateus depois do elogio no LinkedIn ("simples e direto, sem login e sem paywall, me deu um norte em 2 minutos"): deixar a ajuda "mais top" e alinhada às mudanças do T64 (fase de testes) e da CBS de 10,4%.

- Central: "Comece aqui: 2 minutos, sem cadastro" (3 passos e "Simular agora"), atalhos para contador e para quem vai precisar de CNPJ, busca (`BuscaAjuda.tsx`, filtra no aparelho, sem acento), cartões em "Sem cadastro" e "Com a conta grátis", perguntas, opinião (`ComoDarOpiniao.tsx`).
- Cada guia em `/ajuda/[guia]`, com tempo estimado, acesso conforme `MODO_ACESSO`, passos, prints, anterior/próximo e BreadcrumbList. Links do site passaram de `/ajuda#guia` para `/ajuda/guia`; sitemap com os 10 guias.
- Pergunta da alíquota montada de `aliquotas.json`. Prints refeitos: simulação (R$ 105,00 numa venda de R$ 1.000), importação, relatório, teste do CNPJ. Print da visão geral da conta retirado (mostrava o plano "Prévia grátis", que mudou no T64).
- `npm run lint`, typegen, `tsc`: ok. `npm test`: 252 ok. `npm run build`: ok (`/ajuda` e os 10 guias estáticos). Playwright 1366 px e 390 px: sem rolagem lateral, sem erro de página. Prints em `/mnt/project-files/telas-site/ajuda-v2/`.

## Merge e pesquisas prontas (10/12/2026)

- Mateus autorizou; PR #69 merged e deploy de produção conferido (`/ajuda/importar` com o texto da fase de testes).
- Pedido seguinte: "coloque algumas pesquisas que podem ajudar o usuário". Feito: 10 pesquisas prontas (`PESQUISAS_PRONTAS`), busca com palavras vazias ignoradas e título valendo 3 pontos, resultados dos artigos e do glossário, 5 perguntas novas tiradas dos artigos (cada uma com link para o artigo e suas fontes). Conferido no navegador que cada pesquisa pronta traz a pergunta certa no topo.
- `npm test` 252 ok, lint, tipos, build ok. Prints em `/mnt/project-files/telas-site/ajuda-v3/`.
