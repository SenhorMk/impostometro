# 14/12/2026: T72, conteúdo do post do Instagram conferido e levado ao site

## Escopo

Comparar o carrossel do Instagram enviado pelo Mateus (slides 2 a 8, prints na conversa) com o site, conferir cada ponto em fonte oficial e cobrir o que faltava. O Instagram é bloqueado no ambiente do agente; o Mateus mandou os prints.

## Ponto a ponto

| Slide | O post diz | Conferido em | Veredito | Onde ficou no site |
|---|---|---|---|---|
| 2 | Split payment: 2027 teste, opcional, entre empresas; 2028 obrigatório | Receita (doc técnica 03/06/2026; comunicado 30/09/2026, testes desde 15/10); Estadão/DGABC 30/08/2026 (Receita prevê 2028) | Certo, mas 2028 é previsão e não está em norma | `/artigos/split-payment` (novo), ajuda, linha do tempo |
| 3 | Simples: imposto na emissão da nota; regime de caixa paga em dezembro | Receita 24/11/2026, Resolução CGSN nº 196/2026 | Certo ("dezembro" = apuração de dezembro de 2026) | `/artigos/simples-nacional-imposto-na-emissao-da-nota` (novo), ajuda |
| 4 | Autônomo acima de R$ 40,5 mil/ano precisa de CNPJ | LC 214, art. 26; Ato Conjunto RFB/CGIBS nº 6/2026 | Certo (já estava no site) | `/artigos/preciso-de-cnpj-em-2027` |
| 5 | "CNPJ técnico", nota, CBS/IBS + IR até 27,5% | Receita, CNPJ da pessoa física | Certo; 27,5% é a faixa máxima, não incide sobre tudo | artigo do CNPJ (IR à parte), resumo |
| 6 | Aluguel: >3 imóveis e >R$ 240 mil; temporada "~44%" | LC 214, arts. 251 e 253 (texto via LegJur); porte: hospedagem 200048, art. 281, 40% | Limites certos (já estavam); 44% engana: soma IR máximo com estimativa de 2033 | `/artigos/aluguel-por-temporada-2027` (novo, exemplo do porte), ajuda |
| 7 | Imposto Seletivo em 2027, mais caro; IPI zera | `/imposto-seletivo` (MP 1.399, Fenacon, EC 143/2026 do PR #83), Receita "entenda a reforma" | IS (desde 02/02/2027) e IPI certos; "mais caro" não é automático em 2027 | seção nova em `/imposto-seletivo`, resumo |
| 8 | CIB, "CPF do imóvel", vale em janeiro | Receita, perguntas e respostas do CIB | Certo (capitais já em 2026; demais municípios em janeiro de 2027) | `/artigos/cib-cpf-do-imovel` (novo), glossário, ajuda |

**Suposição:** o planalto.gov.br não abriu inteiro pela busca do agente; os arts. 251 e 253 da LC 214 foram lidos no LegJur (texto compilado com a LC 227/2026).

## Comandos e resultados

- `npm run lint`: sem erro.
- `npm test`: 324 de 324.
- `npx next typegen && npx tsc --noEmit`: sem erro.
- `npm run build`: ok; os 5 artigos novos saem estáticos.
- Playwright em `next start`: as 5 páginas respondem 200 no celular (iPhone 13) e no computador (1366 px); exemplo da hospedagem mostra "total de R$ 63,00 (6,30% do valor)"; ajuda e `/imposto-seletivo` mostram as partes novas. Erros de console só do script da Vercel Analytics, que não existe fora da Vercel. Prints em `telas-site/post-instagram-2027/` nos arquivos do projeto.

## Limitações

- Revisão contábil não feita. O texto não é aconselhamento.
- O site continua sem calcular IR, DAS, MEI e o redutor social do aluguel.
