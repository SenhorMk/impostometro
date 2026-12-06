# T55 · Guia e teste "Preciso de CNPJ em 2027?"

| Campo | Valor |
|---|---|
| Status | 🟡 Código no [PR #63](https://github.com/SenhorMk/impostometro/pull/63). Diário: [`../diario/2026-12-06-t55-preciso-de-cnpj.md`](../diario/2026-12-06-t55-preciso-de-cnpj.md) |
| Marco e prioridade | C · P1 (conteúdo e aquisição orgânica) |
| Depende de | T19/T30 (estrutura dos guias) |
| Responsável | Agente de conteúdo |
| Decisão | Mateus, 06/12/2026: marketing para contadores e para pessoas que passam a ser obrigadas a ter CNPJ e emitir nota; números da lei "conferidos" por ele; "faça todas" as sugestões (esta é a 1ª) |

Como pessoa física que vende ou presta serviço, quero saber em 1 minuto se preciso de CNPJ e nota em 2027, com o artigo da lei, sem exagero; como dono, quero uma página que responda à busca "preciso de CNPJ em 2027" e leve à calculadora e ao contador.

## Critérios de aceite

- [x] Guia `/artigos/preciso-de-cnpj-em-2027` com as regras, quem fica de fora, inscrição e fontes (Receita, LC 214, guia da Receita, CFC sobre o Ato Conjunto 6/2026). Entra sozinho no sitemap, na lista de guias e no topo dos guias da home.
- [x] Teste no topo do guia (`TesteCnpj`): 8 situações (autônomo, aplicativo, aluguel, venda de imóveis, produtor rural, MEI, empresa, sem atividade) e as perguntas de cada uma.
- [x] Regras puras em `site/src/lib/cnpj-pessoa-fisica.ts`, fora do `src/motor/`, com os limites num objeto só (`LIMITES`) e 10 testes nas bordas (`cnpj-pessoa-fisica.test.ts`).
- [x] Sem a resposta necessária, o teste pede o dado (nunca chuta). Toda resposta "entra" diz que o CNPJ da pessoa física não vira empresa, mostra a base legal e manda conversar com um contador sobre MEI ou Simples.
- [x] Nada é enviado nem guardado: o teste roda no navegador (sem mudança no inventário LGPD).
- [x] "60.000" é lido como sessenta mil (ponto de milhar).
- [x] Lint, testes (202), tipos e build; telas no celular e no computador.
- [ ] Revisão de um contador (os números foram conferidos pelo Mateus, não por contador).

## Regras usadas

| Situação | Entra quando | Base |
|---|---|---|
| Autônomo, liberal | receita de R$ 40.500 ou mais por ano | LC 214, art. 21 e 26 |
| Aplicativo | 25% do bruto chega a R$ 40.500 (R$ 162 mil brutos) | LC 214, art. 26 |
| Aluguel | mais de 3 imóveis e mais de R$ 240 mil no ano anterior, ou mais de R$ 288 mil no ano | LC 214, art. 251 |
| Venda de imóveis | mais de 3 comprados há menos de 5 anos, ou mais de 1 construído | LC 214, art. 251 |
| Produtor rural | R$ 3,6 milhões ou mais, ou opção | LC 214; Ato Conjunto 8/2026 |
| Abaixo do limite | nanoempreendedor: dispensa de CNPJ e nota até 31/12/2028 | Ato Conjunto 6/2026 |

Data da obrigação (01/01/2027): Decreto 13.075/2026 e Resolução CGIBS 13/2026.

**Suposição:** a borda do nanoempreendedor é "receita inferior a 50% do limite do MEI", então R$ 40.500 exatos já entram. Conferir no texto da LC 214 no Planalto (a rede do agente não abre).

## Manutenção

Quando o limite do MEI mudar ou o IPCA corrigir os valores de imóveis e produtor rural, atualize `LIMITES` e `ATUALIZADO_EM` em `cnpj-pessoa-fisica.ts`, os números do artigo em `site/src/dados/conteudo.ts` e os testes.
