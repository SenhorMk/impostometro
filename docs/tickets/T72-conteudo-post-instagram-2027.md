# T72 · Conteúdo: as 7 mudanças de 2027 que circulam nas redes, conferidas na fonte

| Campo | Valor |
|---|---|
| Status | 🟡 Em PR. Sem SQL, sem variável, sem mudança no porte. Diário: [`../diario/2026-12-14-t72-conteudo-post-instagram.md`](../diario/2026-12-14-t72-conteudo-post-instagram.md) |
| Marco e prioridade | B · P1 (SEO e divulgação) |
| Depende de | T19 (conteúdo), T63 (ajuda), T70 (Imposto Seletivo) |
| Responsável | Agente de site. Mateus aprova no PR |

Como dono de pequeno negócio ou autônomo que viu um carrossel no Instagram sobre 2027, quero achar no site cada ponto explicado, com a fonte oficial, e saber o que é verdade, o que é previsão e o que é exagero.

## Origem

Em 14/12/2026 o Mateus mandou um post do Instagram (carrossel, slides 2 a 8) e pediu para comparar com o site e atualizar. Pontos do post: split payment (2027 teste, 2028), Simples com receita na emissão da nota, autônomo acima de R$ 40,5 mil com CNPJ, "CNPJ técnico", aluguel/Airbnb (3 imóveis, R$ 240 mil, "~44%"), Imposto Seletivo e IPI zerado, CIB ("CPF do imóvel").

## O que foi feito (técnico)

- `site/src/dados/conteudo.ts`: 6 fontes novas (Receita: split payment junho/setembro, CGSN 196, CIB; Estadão/DGABC sobre 2028; Fenacon sobre a MP do IS). 5 artigos novos: `o-que-muda-em-2027` (resumo ponto a ponto, com veredito), `split-payment`, `simples-nacional-imposto-na-emissao-da-nota`, `aluguel-por-temporada-2027`, `cib-cpf-do-imovel`. Artigos atualizados: CNPJ (temporada art. 253 e IR à parte), Simples (seção CGSN 196), linha do tempo (o que mais começa em 2027). Glossário: CIB.
- `Secao.link` opcional: cada seção pode apontar para o guia que a aprofunda (renderizado em `app/artigos/[slug]/page.tsx`).
- `components/ExemploHospedagem.tsx` (`ferramenta: "exemplo-hospedagem"`): o exemplo de hospedagem de 2027 é calculado pelo porte no build (`calcularExemplo("hotel")`, classificação 200048, art. 281, redução de 40%). Nenhum número escrito à mão.
- `site/src/dados/ajuda.ts`: 4 perguntas novas (split payment, Simples na emissão da nota, aluguel/Airbnb, CIB) e 2 pesquisas prontas.
- `/imposto-seletivo`: seção "Vai ficar mais caro? E o IPI?".

## Critérios de aceite

- [x] Cada ponto do post tem página no site, com fonte oficial ou, quando só existe declaração à imprensa, a fonte jornalística e o aviso de que ainda não é norma.
- [x] Correções do post explicadas sem copiar número sem fonte: "44%" (IR na faixa máxima + estimativa de 2033), "2028" (previsão, sem norma), "mais caro na prateleira" (alíquotas de 2027 repetem o IPI, segundo a Fenacon).
- [x] Valor de 2027 da hospedagem vem do porte (R$ 63,00 em R$ 1.000, 6,30%, no build de 14/12/2026).
- [x] Lint, 324 testes, tipos e build passam; páginas conferidas em celular (iPhone 13) e computador (1366 px).
- [ ] Revisão do texto pelo Mateus e, quando houver, por contador (T02/T19).
