# T75 · Conteúdo: em 2027, o crédito de CBS depende do fornecedor

| Campo | Valor |
|---|---|
| Status | 🟡 Em PR. Sem SQL, sem variável, sem mudança no porte. Diário: [`../diario/2026-12-17-t75-guia-credito-fornecedor.md`](../diario/2026-12-17-t75-guia-credito-fornecedor.md) |
| Marco e prioridade | B · P1 (SEO e divulgação) |
| Depende de | T19 (conteúdo), T63 (ajuda), T72 (guias com exemplo do porte) |
| Responsável | Agente de site. Mateus aprova no PR |

Como empresário do regime regular, quero entender por que dois fornecedores com o mesmo preço podem me custar diferente em 2027, para perguntar aos meus fornecedores e comparar o custo depois do crédito. Como fornecedor do Simples, quero saber por que meu cliente pode preferir quem dá crédito cheio, para avaliar com o contador a opção de recolher CBS e IBS por fora.

## Origem

Em 17/12/2026 o Mateus pediu "um post no site" sobre o tema do post de sexta 19/12 (PR #88, "Mesmo preço, custo diferente").

## O que foi feito (técnico)

- `site/src/dados/conteudo.ts`: artigo `credito-depende-do-fornecedor-2027` (7 seções: por que pesa, regime regular, Simples, irregular, "se você compra", "se você é fornecedor do Simples", limites do site), fonte nova `lc123`, link no artigo `credito-de-cbs-e-ibs` para o novo.
- `site/src/components/ExemploFornecedor.tsx` (`ferramenta: "exemplo-fornecedor"`): loja de roupas (NCM 61091000, cClassTrib 000001, São Paulo, 01/01/2027) compra por R$ 100 e vende por R$ 200; a CBS das duas notas sai do porte no build. A CBS paga é a CBS da venda menos o crédito (subtração em centavos). O crédito do fornecedor do Simples NÃO tem número: só a faixa entre crédito cheio e crédito zero, porque o site não calcula o DAS (regra 3 do AGENTS.md).
- `site/src/dados/ajuda.ts`: pergunta `credito-fornecedor` e pesquisa pronta "Fornecedor do Simples".

## Critérios de aceite

- [x] Valores do exemplo vêm do porte (1.7.3, tabela 2026-12-13, CBS 10,4%): compra R$ 100 → CBS R$ 10,40; venda R$ 200 → CBS R$ 20,80; com crédito cheio paga R$ 10,40.
- [x] Nenhum número inventado para o crédito do Simples; o texto explica por quê.
- [x] Artigos citados: LC 214/2025, art. 27, art. 41 §§ 3º e 4º, art. 47 caput, § 1º II, § 2º I, § 9º II, art. 54; LC 123/2006, art. 23 §§ 1º-A e 2º.
- [x] Sem "economize" nem "obrigatório"; os dois ângulos (comprador e fornecedor do Simples) e CTA para o simulador e a ajuda.
- [x] Lint, 330 testes, tipos e build passam; página conferida em celular (iPhone 13) e computador (1366 px).
- [ ] Revisão do texto pelo Mateus e, quando houver, por contador (T02/T19).
