# 06/12/2026 · T55: guia e teste "Preciso de CNPJ em 2027?"

## Escopo

Primeira das sugestões do documento "05 - Concorrência e direcionamento de marketing" (Drive do Mateus, 06/12). Ticket: [T55](../tickets/T55-preciso-de-cnpj-em-2027.md).

## Fontes

- Receita Federal, página "CNPJ da pessoa física" (inscrição só cadastral; coletor desde 30/11/2026; obrigação a partir de 01/01/2027).
- Guia de perguntas e respostas da Receita (imóveis, produtor rural, dispensas), conforme resumo publicado pela Adial em novembro de 2026.
- Decreto 13.075/2026 e Resolução CGIBS 13/2026 (adiamento), conforme Minuto Tributo.
- Ato Conjunto RFB/CGIBS 6/2026 (nanoempreendedor), notícia do CFC.
- O Planalto não abre pela rede do agente: artigos da LC 214 citados a partir dessas fontes. O Mateus conferiu os números em 06/12.

## Implementação

- `site/src/lib/cnpj-pessoa-fisica.ts` (regras) e `cnpj-pessoa-fisica.test.ts` (10 testes).
- `site/src/components/TesteCnpj.tsx` (formulário no navegador, resposta com foco para leitor de tela).
- `site/src/dados/conteudo.ts`: artigo novo com `ferramenta: "teste-cnpj"` e 3 fontes novas; `site/src/app/artigos/[slug]/page.tsx` mostra o teste.

## Comandos e resultados

- `npm run lint`: sem erros. `npm test`: 202 passaram, 0 falharam (depois de atualizar com a main, que trouxe o PR #62). `npx next typegen && npx tsc --noEmit`: sem erros. `npm run build`: ok.
- Playwright contra `next start`: autônomo com "60.000" → entra; aluguel 5 imóveis e "300.000" → entra; aplicativo "90000" → não entra (R$ 22.500 na conta). Telas em `/mnt/project-files/telas-site/cnpj-2027/` (celular e computador).
- Achado e corrigido no teste visual: "60.000" era lido como 60.
- Conferido na página de aluguel que a calculadora aplica a redução de 70%, como o texto diz.

## Limitações

- Revisão contábil pendente.
- O redutor social do aluguel (R$ 600 por imóvel) é citado, mas a calculadora do site ainda não desconta.
- Cartórios aparecem só no texto do guia, não no teste.
- PR: https://github.com/SenhorMk/impostometro/pull/63

## Correções da revisão do Mateus (06/12/2026, à noite)

- Aluguel: dois gatilhos separados (art. 251, § 2º). 1 imóvel, R$ 0 no ano passado e R$ 400 mil neste ano agora dá "entra". A receita deste ano virou pergunta obrigatória (pode ser 0).
- Venda de imóveis: perguntas do próprio ano; sem elas o teste pede o dado em vez de dispensar.
- IPCA: nova situação "perto do limite" até 10% acima do valor da lei, sem conclusão.
- O texto do guia foi corrigido nos mesmos pontos. O Planalto continua sem abrir pela rede do agente; as regras seguem a leitura do art. 251 feita pelo Mateus na revisão.

