# T77 · Ferramentas à vista: página /ferramentas, grade na página inicial, menu no celular e ferramentas na conta

| Campo | Valor |
|---|---|
| Status | 🟡 Em PR. Sem SQL, sem variável, sem mudança no porte. Diário: [`../diario/2026-12-17-t77-ferramentas-visiveis.md`](../diario/2026-12-17-t77-ferramentas-visiveis.md) |
| Marco e prioridade | B · P1 (conversão e UI/UX) |
| Depende de | T45 (área da conta), T63 (ajuda), T75 e T76 (ferramentas que estavam dentro de guias) |
| Responsável | Agente de site. Mateus aprova no PR |

Como pessoa que chega ao site, quero ver logo o que dá para fazer (comparar 2026 x 2027, crédito do estoque, teste do CNPJ...) sem precisar abrir um guia. Como pessoa com conta, quero as funções do site à vista dentro da minha conta.

## Origem

17/12/2026, Mateus: "essas novas funcionalidades estão muito escondidas", "não quero que o site fique tão parecendo um blog, pode ser um pouquinho mais dinâmico", "tenho que entrar num post pra usar o crédito", "as opções devem ficar mais visíveis inclusive dentro do seu perfil".

## O que foi feito (técnico)

- `src/dados/ferramentas.ts`: catálogo único (id, nome, resumo, href, ícone, grupo, `conta`, `novo`, `inicio` e `pagina` para as que moravam num guia). Tudo abaixo lê daqui.
- `/ferramentas`: todas as ferramentas em 4 grupos (Calcular, Planejar 2027, Na sua conta, Entender e conectar), com JSON-LD `ItemList`.
- `/ferramentas/[slug]` (6 páginas estáticas): comparar-2026-e-2027, credito-do-estoque, credito-do-fornecedor, preciso-de-cnpj, checklist-2027, aluguel-por-temporada. A ferramenta vem primeiro; o guia fica a um clique ("Entenda o assunto"). JSON-LD `WebApplication` + `BreadcrumbList`. Os guias continuam com a ferramenta no topo (SEO dos artigos não muda).
- `components/ferramentas/`: `Icone.tsx` (19 ícones SVG próprios), `Cartoes.tsx` (cartão com sombra "carimbo" e seta que anda no hover; `naConta` tira as etiquetas), `FerramentaEmbutida.tsx` (o mesmo `switch` do artigo, agora compartilhado; `Artigo.ferramenta` usa `IdEmbutida`).
- Página inicial: seção "Ferramentas" logo abaixo da calculadora com 8 cartões e "Ver todas as ferramentas".
- Cabeçalho: botão "Ferramentas" em destaque no computador (links em `components/links-cabecalho.ts`); no celular, `MenuCelular.tsx` (ícone de menu com as 6 ferramentas principais e as páginas; fecha ao trocar de página e com Esc). Antes, o celular não tinha menu.
- Guias: no fim de cada artigo, "Ferramentas para usar agora" (6 cartões).
- Conta: "Suas ferramentas" no topo da Visão geral (6 atalhos) e seção nova `/conta/ferramentas` no menu da conta (entrada em `SECOES`).
- Movimento: `.cartao-surgir` em `globals.css` (sobe de leve ao entrar na tela, por `animation-timeline: view()`, sem JavaScript; parado para quem pede menos movimento).
- `sitemap.ts`, rodapé ("Todas as ferramentas") e `dados/ajuda.ts` (pergunta "Onde ficam todas as ferramentas?" e links do teste de CNPJ, 2026 x 2027 e estoque apontando para as páginas próprias).

## Critérios de aceite

- [x] Nenhuma ferramenta só existe dentro de um guia: todas têm cartão em `/ferramentas` e as 6 embutidas têm página própria.
- [x] Ferramentas visíveis na página inicial, no cabeçalho (computador e celular) e na conta (Visão geral + seção própria).
- [x] Nenhum cálculo novo nem número escrito à mão: as páginas reaproveitam os componentes existentes (porte e `src/lib`).
- [x] Lint, testes, tipos e build passam; conferido em 1366 px, iPhone 13 e 360 px, conta com Supabase simulado e dados fictícios.
- [ ] Mateus aprovar o visual no PR.
