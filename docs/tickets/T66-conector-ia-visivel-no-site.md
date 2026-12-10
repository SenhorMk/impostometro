# T66 · Deixar o conector de IA (ChatGPT e Claude) evidente no site

| Campo | Valor |
|---|---|
| Status | ✅ No ar (PR #74 merged em 10/12/2026; `/ia` respondeu 200 em produção). Sem SQL e sem variável. Diário: [`../diario/2026-12-10-t66-conector-ia-no-site.md`](../diario/2026-12-10-t66-conector-ia-no-site.md) |
| Marco e prioridade | C · P1 (divulgação) |
| Depende de | T65 (API pública e servidor MCP, já no ar) |
| Responsável | Agente de site. Mateus aprova no PR |

Como visitante do site, quero descobrir que posso usar o Calcula Reforma dentro do ChatGPT ou do Claude e conseguir ligar sozinho, copiando o endereço e seguindo um passo a passo curto.

## O que foi feito (técnico)

- Página nova **`/ia`** (`src/app/ia/page.tsx`): endereço do conector com botão Copiar, conversa de exemplo, perguntas que dá para fazer (uma por ferramenta), passo a passo do Claude (`#claude`) e do ChatGPT (`#chatgpt`), outros assistentes (Claude Code), por que confiar, API para desenvolvedores (`#api`, link para o OpenAPI). Dados estruturados `HowTo`. Entrou no sitemap.
- Página inicial: selo "Novo · Pergunte também no ChatGPT e no Claude" logo abaixo do texto principal (aparece no celular) e seção `#ia` "Com IA" depois do exemplo da pizzaria, com o endereço para copiar e a conversa de exemplo.
- Menu do topo (computador): "Usar com IA". Rodapé: "Usar no ChatGPT e no Claude" e "API para desenvolvedores".
- Central de ajuda: guia novo `/ajuda/ia` e pergunta "Dá para usar no ChatGPT ou no Claude?".
- Componentes: `CopiarEndereco.tsx` (cliente, área de transferência) e `inicio/ConversaIA.tsx`. Os números da conversa de exemplo vêm do porte (`calcularExemplo("restaurante")`, o mesmo do recibo), nunca digitados.
- `ENDERECO_MCP` em `lib/config.ts`: sempre o endereço de produção, também nas prévias.

## Critérios de aceite

- [x] Quem entra na página inicial vê o conector sem rolar no celular (selo "Novo") e numa seção própria.
- [x] Página `/ia` com endereço copiável (botão testado no navegador) e passo a passo do Claude e do ChatGPT iguais aos de `docs/api-e-mcp.md`.
- [x] Link no menu, no rodapé e na central de ajuda; `/ia` no sitemap.
- [x] Números de exemplo vindos do porte; aviso de que ChatGPT e Claude são marcas de terceiros sem ligação com o site, e de que o site não é do governo.
- [x] LGPD: nada novo coletado (o botão Copiar roda só no aparelho).
- [x] Lint, testes, tipos, build e prints no celular (iPhone 13) e no computador (1366 px): `/mnt/project-files/telas-site/conector-ia/`.
- [x] Conferir em produção depois do merge (10/12: `/ia` 200 com o título novo).
