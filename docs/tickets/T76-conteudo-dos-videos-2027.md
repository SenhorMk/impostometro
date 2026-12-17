# T76 · Conteúdo e ferramentas tirados de 4 vídeos sobre 2027 (estoque, 2026 x 2027, MEI, Pix, checklist, notas de débito, glossário)

| Campo | Valor |
|---|---|
| Status | 🟡 Em PR. Sem SQL, sem variável, sem mudança no porte. Diário: [`../diario/2026-12-17-t76-conteudo-dos-videos-2027.md`](../diario/2026-12-17-t76-conteudo-dos-videos-2027.md) |
| Marco e prioridade | B · P1 (SEO, divulgação e conversão) |
| Depende de | T19 (conteúdo), T55 (teste de CNPJ), T63 (ajuda) |
| Responsável | Agente de site. Mateus aprova no PR |

Como dono de empresa, quero ver quanto muda do PIS/Cofins de 2026 para a CBS de 2027 e quanto o meu estoque vira de crédito, para ajustar preço e caixa. Como MEI ou autônomo, quero entender o que muda para mim e se o Pix é taxado, sem cair em boato.

## Origem

Em 17/12/2026 o Mateus pediu um relatório de 4 vídeos do YouTube sobre a reforma ([doc](https://claude.ai/artifact/4iYBzWw56No5pxDUM1cuJ2)) e aprovou os itens 2 a 8 da seção "Como colocar no site". O item 1 (limite do nanoempreendedor de R$ 55 mil, LC 238/2026) espera o Orçamento de 2027.

## O que foi feito (técnico)

- Item 2, `/artigos/credito-de-cbs-sobre-o-estoque`: `src/lib/credito-estoque.ts` (9,25% × estoque elegível, 12 parcelas em centavos, quem tem direito, exclusões; LC 214 art. 381) + `components/CalculadoraEstoque.tsx` (`ferramenta: "credito-estoque"`, só no navegador).
- Item 8, `/artigos/comparar-2026-e-2027`: `src/lib/comparar-2026-2027.ts` (PIS/Cofins 2026 pelas alíquotas gerais da lei: presumido 0,65% + 3%, real 1,65% + 7,6% com crédito das compras) + `components/Comparar2026x2027.tsx` (`ferramenta: "comparar-2026-2027"`). O lado de 2027 (CBS e IBS da venda e da compra) vem do porte por `/api/calcular`; a compra usa o item "roupas" (cClassTrib 000001, alíquota cheia) como **Suposição** de fornecedor do regime regular.
- Item 5, `/artigos/checklist-reforma-2027-por-regime`: `src/lib/checklist-2027.ts` + `components/ChecklistRegime.tsx` (marcações só na tela; botão imprime/salva PDF pelo `#relatorio-impressao`).
- Itens 3, 4 e 6: artigos `mei-em-2027`, `pix-vai-ser-taxado-em-2027` (com o teste de CNPJ) e `nota-de-debito-e-nota-de-credito`.
- Item 7: 7 termos no glossário (apuração assistida, não cumulatividade plena, alíquota zero e isenção, IBS UF e Município, nota de débito e crédito, crédito presumido do estoque, nanoempreendedor).
- `dados/ajuda.ts`: 4 perguntas novas. `quanto-vou-pagar-em-2027` passa a apontar para a comparação. 11 fontes novas em `FONTES`.

## Critérios de aceite

- [x] Nenhum número de CBS/IBS escrito à mão: 2027 vem do porte (1.7.3, tabela 2026-12-13, CBS 10,4%); as contas fora do porte (estoque e PIS/Cofins) ficam em `src/lib`, com o artigo da lei e o aviso na tela.
- [x] Testes novos: `credito-estoque.test.ts` (5) e `comparar-2026-2027.test.ts` (5); parcelas somam o crédito ao centavo.
- [x] Textos seguem as regras de marketing: "obrigado" só com a condição, sem "abrir empresa", sem ameaça de multa, conteúdo de pessoa física termina com o contador.
- [x] Lint, 340 testes, tipos e build passam; páginas conferidas em iPhone 13 e 1366 px; PDF do checklist gerado.
- [ ] Revisão do texto pelo Mateus e, quando houver, por contador (T02/T19).
- [ ] Item 1 (limite do nanoempreendedor em 2027) depois do Orçamento de 2027.
