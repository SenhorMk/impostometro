# T59 · Painel do mês: CBS e IBS das notas organizados por mês, por produto e pelo que ficou de fora

| Campo | Valor |
|---|---|
| Status | 🟡 Em PR (06/12/2026); falta conferir com uma conta real que tenha importações guardadas |
| Marco | B |
| Prioridade | P1 (pedido do Mateus em 06/12/2026: "dashboard para organizar os números e as notas") |
| Pontos | 3 |
| Depende de | T17 (lote), T18/T43 (histórico com período), T27 (cobertura no detalhe), T35 (premissas), T45 (área da conta) |
| GitHub | https://github.com/SenhorMk/impostometro/pull/64 |

## História

Como empresário ou contador que importa as notas todo mês, quero um painel na minha conta que mostre quanto deu de CBS e IBS em cada mês, como mudou do mês anterior, quais produtos ou serviços pesam mais e quais notas ficaram de fora, para entender o imposto sem abrir cálculo por cálculo.

## Decisão de desenho (por que não há tabela nova nem SQL)

O histórico (`public.calculos.detalhe`, tipo `DetalheXml`) já guarda, para cada importação, os números de cada nota e de cada item: `notas[]` (resultado da calculadora por item, em centavos) e `lidas[]` (chave, número, série, data, município, itens com descrição, NCM e classificação, **sem** cliente final), além de `premissas` (T35) e `cobertura` (T27). O painel só lê e soma isso no navegador.

- Nenhum dado novo é coletado ou guardado: o inventário LGPD muda só na finalidade do tratamento "Histórico". Não há fluxo de dados novo, por isso `VERSAO_TERMOS` não sobe (regra 9 do `AGENTS.md`).
- Nenhuma migração: o Mateus não precisa rodar SQL.
- RLS existente (`ler_os_proprios_calculos`) garante que cada conta só lê as próprias linhas.

**Suposição:** a descrição do produto (xProd) é dado da empresa, não dado pessoal. Já estava no inventário do histórico.

## Regras de soma (src/lib/painel.ts)

1. Só cálculos de origem `xml`. Simulações manuais não entram (são testes de preço, não vendas) e a tela diz isso.
2. **Sem repetição:** a mesma nota (mesma chave de 44 dígitos) em mais de um cálculo entra uma vez, valendo o cálculo com `criado_em` mais recente (normalmente a revisão com classificações confirmadas). A tela informa quantas versões antigas ficaram de fora.
3. **Mês da nota:** o mês é o da data de emissão de cada nota (`lidas[].data`), não o dia do cálculo nem o `periodo_inicio` do lote. Um lote com notas de dois meses divide-se corretamente.
4. Item não calculado (`ok: false`) soma 0 e aparece em "O que ficou de fora" com o motivo da calculadora (a data embutida na mensagem é retirada só para agrupar o mesmo motivo).
5. Cálculos guardados só com totais (`detalhe = null`, lote acima de `LIMITE_DETALHE_BYTES`) não viram notas; aparecem listados no mês do período deles, com o total, e remetem ao histórico.
6. Leitura limitada aos cálculos de XML cujo fim de período cai nos 13 meses mais recentes (`calculosParaOPainel`), 5 por vez (`abrirVariosDoHistorico`).
7. Carga sobre as vendas = (CBS + IBS) ÷ base dos itens calculados. É só uma divisão dos números da calculadora, explicada na tela.
8. Produto = mesma descrição normalizada (sem acento, maiúscula ou espaço extra) + mesmo NCM; mostra a grafia mais usada.

## Critérios de aceite

- [x] Nova seção `/conta/painel` ("Painel do mês") no menu da conta (`SECOES`), dentro do grupo `conta/(painel)`, com atalho na Visão geral.
- [x] Escolha do mês (só meses com notas), padrão = mês mais recente com notas.
- [x] Números do mês: CBS + IBS, CBS, IBS, base, carga sobre as vendas e quantidade de notas e itens, cada um comparado ao mês anterior (diferença em R$ e em %; % omitido quando o anterior é zero).
- [x] Gráfico de barras empilhadas CBS/IBS mês a mês (até 13 meses, meses vazios no meio aparecem zerados), com legenda, dica ao passar o mouse, toque para abrir o mês e tabela equivalente ("Ver em tabela"). Cores conferidas no validador de paleta (daltonismo e contraste).
- [x] "De onde vem o imposto": produtos e serviços do mês ordenados por CBS + IBS, com parte do mês, base, CBS, IBS, NCM, classificação e itens não calculados (10 primeiros + "mostrar todos").
- [x] "O que ficou de fora": itens não calculados por motivo; notas fora de cada importação que trouxe notas do mês (cancelada, repetida, outra empresa, fora do período, limite), pendências e lacunas na numeração; importações só com totais.
- [x] Aviso de rascunho quando notas do mês usam classificação sugerida e não confirmada.
- [x] Transparência: como os números foram feitos, versão da calculadora e da tabela de alíquotas do mês (avisa se difere da atual), atribuição MIT, aviso de simulação, link para o histórico.
- [x] Planilha do mês (CSV no padrão do Excel brasileiro): totais, produtos e cada nota, com códigos protegidos (`="..."`) e células com `=`/`+`/`-`/`@` neutralizadas.
- [x] Estado vazio com caminho para importar; erro de leitura com mensagem.
- [x] LGPD: finalidade do histórico atualizada em `privacidade.ts` e `docs/lgpd.md`. "Baixar meus dados" já exporta `calculos` completo (sem mudança).
- [x] 10 testes em `src/lib/painel.test.ts`.
- [x] Teste no navegador (1366 px e iPhone 13) com dados calculados pelo porte e respostas do Supabase simuladas.
- [ ] Conferido com uma conta real em produção que tenha importações guardadas.

## Fora do escopo

- Comparar com o imposto de hoje (PIS, Cofins, ICMS, ISS): T31.
- Créditos das compras (débito menos crédito): T26.
- Várias empresas por conta e filtro por empresa: T62 (PR #66). Quando os dois estiverem na main, filtrar o painel com `useEmpresas(usuario.id)` (`src/lib/empresas-navegador.ts`) e `filtrarPorEmpresa(itens, ativa)` (`src/lib/empresas.ts`), só quando `listarHistorico().porEmpresa` for verdadeiro e o modo for "varias".
- NFS-e: entra no painel automaticamente quando a importação de NFS-e gravar o mesmo `DetalheXml`.
- Gráfico por produto ao longo dos meses: só quando houver pedido.

## Como ficou

- `site/src/lib/painel.ts`: `calculosParaOPainel`, `notasDoPainel`, `resumoPorMes`, `diferenca`, `produtosDoMes`, `coberturaDoMes`, `planilhaDoMes`, `somarMeses`.
- `site/src/lib/historico-navegador.ts`: `abrirVariosDoHistorico` (só leitura).
- `site/src/components/conta/PainelMes.tsx` e `site/src/app/conta/(painel)/painel/page.tsx`.
- `site/src/components/conta/PainelConta.tsx` (menu) e `VisaoGeral.tsx` (atalho).
