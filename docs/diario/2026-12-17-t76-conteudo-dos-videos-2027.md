# 17/12/2026: T76, conteúdo e ferramentas tirados de 4 vídeos sobre 2027

## Escopo

Itens 2 a 8 do relatório dos vídeos ([doc](https://claude.ai/artifact/4iYBzWw56No5pxDUM1cuJ2)), aprovados pelo Mateus em 17/12: calculadora do crédito do estoque, comparação 2026 x 2027, guias do MEI, do Pix e das notas de débito e crédito, checklist por regime com PDF e glossário. O item 1 espera o Orçamento de 2027. O Mateus pediu a comparação 2026 x 2027 mesmo sendo conta fora da calculadora oficial ("é um meio de chamar as pessoas e mostrar a diferença").

## Números

- 2027 (porte 1.7.3, tabela 2026-12-13, CBS 10,4%, São Paulo): consultoria empresarial com R$ 10.000 de vendas → CBS R$ 1.040,00, IBS R$ 9,00 já líquido; compra de R$ 1.000 com alíquota cheia → crédito de CBS R$ 104,00. Presumido 2026: PIS/Cofins R$ 365,00. Diferença: +R$ 580,00/mês.
- Estoque: R$ 200.000 → R$ 18.500,00, 11 parcelas de R$ 1.541,66 e a última de R$ 1.541,74.

## Fontes

LC 214/2025 art. 12 § 1º II, art. 26, art. 381 e 383; Decreto 12.955/2026 arts. 605 a 613 (via Pallotta Martins e ConJur); LC 238/2026 (Jettax; condição orçamentária na página de 06/12/2026); Decretos 13.075 e 13.140/2026; Resolução CGSN 195/2026 (Omie); Receita sobre o Pix (Agência Gov, 14/01/2026); Leis 9.718/1998 e 10.833/2003. **Suposição:** o planalto não abre inteiro pela rede do agente; o art. 381 foi lido por fontes secundárias citadas no artigo.

## Comandos e resultados

- `npm run lint`, `npx next typegen && npx tsc --noEmit`: sem erro.
- `npm test`: 340 de 340 (10 novos).
- `npm run build`: ok.
- Playwright em `next start` (iPhone 13 e 1366 px): comparação e estoque calculam, sem erro de JavaScript; a tabela da comparação cortava a coluna 2027 no celular e foi compactada. PDF do checklist gerado. Prints em `telas-site/videos-reforma/` nos arquivos do projeto.

## Limitações

- Comparação é estimativa: sem monofásicos, alíquota zero de PIS/Cofins, Simples, ICMS e ISS; compras supostas com alíquota cheia.
- Revisão contábil pendente (T02/T19).

## PR

[PR #91](https://github.com/SenhorMk/impostometro/pull/91)
