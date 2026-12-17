# 17/12/2026: T75, guia "em 2027, o crédito de CBS depende do fornecedor"

## Escopo

Guia novo em `/artigos/credito-depende-do-fornecedor-2027`, no mesmo tema do post de 19/12 (PR #88): o crédito de CBS de quem compra depende do regime e da regularidade do fornecedor. Dois ângulos: quem compra ("pergunte aos seus fornecedores") e o fornecedor do Simples ("avalie com o contador recolher por fora").

## Números (porte)

Calculados com `calcularExemplo("roupas", valor)` (NCM 61091000, cClassTrib 000001, São Paulo, 01/01/2027), porte 1.7.3, tabela 2026-12-13, CBS 10,4% (Resolução do Senado nº 61/2026):

| Nota | Base | CBS | IBS (teste) |
|---|---|---|---|
| Compra | R$ 100,00 | R$ 10,40 | R$ 0,10 |
| Venda | R$ 200,00 | R$ 20,80 | R$ 0,20 |

Com crédito cheio a loja paga R$ 10,40 de CBS; sem crédito, até R$ 20,80. O crédito do fornecedor do Simples fica sem número (depende da faixa do DAS, que o site não calcula); a conversa original falava em "uns R$ 2 a R$ 3", mas isso não sai da calculadora e ficou de fora.

## Fontes

- LC 214/2025 (planalto, texto compilado): art. 27 (modalidades de extinção do débito), art. 41 §§ 3º e 4º (opção do Simples pelo regime regular de CBS/IBS, exercida na forma da LC 123), art. 47 caput (crédito quando o débito da compra é extinto), § 1º II (documento fiscal eletrônico idôneo), § 2º I (crédito = valor destacado), § 3º (vale para compra de optante), § 9º II (crédito do valor recolhido no Simples), art. 54 (prazo de 5 anos).
- LC 123/2006, art. 23 §§ 1º-A e 2º (redação da LC 214, a partir de 2027): crédito "em montante equivalente ao cobrado por meio desse regime único", alíquota informada no documento fiscal. Citações conferidas no artigo da Migalhas de 27/10/2026.

**Suposição:** o planalto não abre inteiro pela rede do agente; o art. 41 e o art. 47 foram lidos em resumo por ferramenta de busca, e os trechos literais do art. 47 e do art. 23 da LC 123 vieram do artigo da Migalhas. Como a exigência de pagamento será conferida em 2027, com o split payment ainda opcional, depende de regulamentação; o texto diz isso.

## Comandos e resultados

- `npm run lint`: sem erro.
- `npm test`: 330 de 330.
- `npx next typegen && npx tsc --noEmit`: sem erro.
- `npm run build`: ok; o artigo sai estático com o exemplo calculado.
- Playwright em `next start`: página no iPhone 13 e em 1366 px; a primeira versão usava tabela, que escondia a última coluna no celular, e virou cartões. Ajuda mostra a pergunta nova. Prints em `telas-site/credito-fornecedor/` nos arquivos do projeto.

## Limitações

- Revisão contábil pendente (T02/T19).
- O site ainda não desconta créditos nem calcula o DAS (T24, T26).

## PR

[PR #89](https://github.com/SenhorMk/impostometro/pull/89)
