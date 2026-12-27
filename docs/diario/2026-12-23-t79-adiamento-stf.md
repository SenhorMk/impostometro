# 23/12/2026: T79, cobrança adiada para 01/03/2027 pelo STF

## Escopo

O Mateus pediu para olhar as notícias da reforma e atualizar o site. A notícia que muda o site: o STF adiou o início da cobrança da CBS, do IBS e do Imposto Seletivo para 01/03/2027. Detalhes no [ticket T79](../tickets/T79-adiamento-stf-marco-2027.md).

## Fontes

- Rota da Jurisprudência, 22/12/2026: Dino leva ao plenário presencial o acordo que adia CBS, IBS e Seletivo para março; decisão de Toffoli segue válida.
- Gazeta do Povo, 21/12/2026: adiamento de Toffoli segue em vigor.
- InfoMoney, 21/12/2026: Toffoli valida acordo e adia cobrança da CBS e do IBS.
- Outras novidades da semana, sem efeito no cálculo do site: 5 atos da Receita e do Comitê Gestor no DOU extra de 21/12 (base de importação, créditos e recálculo de imóveis, carro PcD/TEA, seguros) e Ato Conjunto RFB/CGIBS nº 15 (prazos do saldo final de 2027).

## Comandos e resultados

- `npm test`: 340 passam, 0 falham (1 teste da conciliação mudou: notas de 05/01/2027 agora são "ano de teste"; as comparadas passaram para 05/03/2027, e há uma checagem nova para 26/02/2027).
- `npm run lint`: sem erro.
- `npx next typegen && npx tsc --noEmit`: sem erro.
- `npm run build`: ok (167 páginas).
- `dataDoCalculo("2027-01-15")` = 2027-03-01; `dataDoCalculo("2027-04-02")` = 2027-04-02; sem data = 2027-03-01.
- Playwright em `next start`, 1366 px e 390 px: página inicial com o selo "cobrança a partir de 01/03/2027", aviso "Atualização" e a pergunta nova; `/imposto-seletivo` diz 1º de março.
- `npm run porte:comparar` não foi rodado: o porte não mudou.

## Limitações

- Não lemos a decisão no portal do STF (bloqueado no ambiente); usamos três veículos que concordam.
- O plenário pode mudar a data. Ver "Se o plenário do STF mudar" no ticket.
- Posts de marketing já publicados que citam janeiro não foram mudados.

## PR

[PR #94](https://github.com/SenhorMk/impostometro/pull/94)
