# T43 · Linha do tempo do histórico, planilha para o contador e anotações

| Campo | Valor |
|---|---|
| Status | 🟡 Código em PR; SQL 20261130120000 pendente no Supabase; teste com conta real pendente |
| Marco | B |
| Prioridade | P1 assinatura (diferencial de venda) |
| Pontos | 3 |
| Depende de | T18 (tabela `calculos`) |
| GitHub | PR deste ticket (ver diário) |

## História

Como empresário, quero ver meus cálculos organizados pelo mês das vendas, com as versões das regras usadas, e mandar o histórico ao contador, para conferir a apuração que o governo vai propor e acompanhar a transição de 2026 a 2033.

## Por que agora

O Mateus viu um vídeo dizendo que as empresas vão precisar "ter o histórico das coisas". A pesquisa em [`guarda-de-historico.md`](../guarda-de-historico.md) separa o que a LC 214/2025 realmente diz (crédito vale 5 anos, apuração assistida, comprovantes até a decadência, créditos de PIS/Cofins) do que é exagero.

## Critérios de aceite

- [x] Histórico agrupado por mês das vendas (período guardado no cálculo); cálculo antigo sem período cai no mês em que foi feito, com aviso.
- [x] Cada mês mostra a soma dos cálculos guardados, com o aviso de que não é a apuração oficial, e avisa: cálculo que parece repetido, lote com notas de mais de um mês, itens não calculados (fora da soma) e tabelas de alíquotas diferentes no mesmo mês.
- [x] Selo no cálculo feito com tabela de alíquotas diferente da atual. Os números guardados não mudam.
- [x] Planilha do histórico (CSV, Excel brasileiro): uma linha por cálculo, mesmos centavos, período, versões e anotação; protegida contra fórmula; com aviso de simulação.
- [x] Anotação de até 500 caracteres por cálculo; o banco só deixa alterar a coluna `anotacao` e só nas próprias linhas.
- [x] Quadro "Por que vale guardar o histórico na reforma", com o artigo de cada prazo e o aviso de que não substitui notas, escrituração nem contador.
- [x] Sem o SQL aplicado, o site continua funcionando como antes (sem período e sem anotação).
- [ ] SQL aplicado no Supabase e conferido com duas contas reais (uma não anota nem lê a outra).
- [ ] Revisão do texto do quadro e dos textos de marketing pelo contador/advogado (T21).

## Fora do escopo

- Comparar o mesmo mês em anos diferentes recalculando com o porte: depende do T36 e de o porte aceitar as alíquotas de cada ano. Não somar ou estimar anos que a calculadora não calculou.
- Qualquer promessa de que o histórico vale como escrituração ou prova.

## Como ficou

- `site/src/lib/historico.ts`: período em `calculoManual`/`calculoLote`; `mesDeReferencia`, `linhaDoTempo`, `feitoComOutraTabela`, `planilhaDoHistorico` (funções puras, testadas em `historico.test.ts`).
- `site/src/lib/historico-navegador.ts`: lê e grava as colunas novas e cai para as antigas se o banco ainda não tiver a migração; `anotarNoHistorico`.
- `site/src/components/Historico.tsx`: linha do tempo, selo de versão, anotação e botão da planilha. `PrazosDaReforma.tsx`: quadro com os artigos.
- `supabase/migrations/20261130120000_historico_linha_do_tempo.sql`: colunas `periodo_inicio`, `periodo_fim`, `anotacao`; preenche o período dos cálculos antigos a partir do `detalhe`; `grant update (anotacao)` e política de update só do dono.

LGPD: a anotação é texto livre da pessoa e pode conter dado pessoal se ela escrever. A tela pede para não escrever CPF, nomes de clientes nem senhas; a coluna é apagada com a conta (cascade). Quando o PR de LGPD (#36) entrar, incluir `anotacao` e o período no inventário (`site/src/lib/privacidade.ts`) e no "baixar meus dados".

---
[← Todos os tickets](README.md) · [Plano de implementação](../plano-implementacao.md)
