# T70 · Imposto Seletivo: revenda calculada, fabricação "não calculado" e página com a lista oficial

| Campo | Valor |
|---|---|
| Status | 🟡 Código em PR. Sem SQL, sem variável. Diário: [`../diario/2026-12-10-t70-imposto-seletivo.md`](../diario/2026-12-10-t70-imposto-seletivo.md) |
| Marco e prioridade | B · P1 |
| Depende de | T08 (motor), T17 (lote), T10 (busca oficial), T65 (API/MCP) |
| Responsável | Agente de site. Mateus aprova no PR |

Como dono de mercado, bar ou distribuidora que vende cerveja, refrigerante ou cigarro, quero ver a CBS e o IBS dessas vendas em 2027, e entender o que é o Imposto Seletivo, sem número inventado.

## O problema encontrado

Na calculadora oficial 1.7.3, todo NCM que tem linha de Imposto Seletivo (IS) exige o grupo `impostoSeletivo` no pedido. Sem ele a resposta é `REG-013` e **nem a CBS nem o IBS saem**. Os 99 NCMs com IS (bebidas açucaradas e alcoólicas, fumo, minério/petróleo/gás, automóveis, aeronaves, embarcações) estavam fora da busca "o que você vende?" (`exportar-codigos.ts` os recusava) e davam erro na importação de XML.

As linhas de IS existem nas tabelas oficiais (`ALIQUOTA_AD_VALOREM_PRODUTO`, `ALIQUOTA_AD_REM_PRODUTO`), mas **todos os valores estão vazios** (`AADV_VALOR`/`AARE_VALOR` nulos): a Receita ainda não carregou as alíquotas da MP 1.399/2026, e a calculadora pede que o chamador informe a alíquota (`REG-035`, "ainda não foi definida em lei").

## O que foi feito (técnico)

- `site/src/lib/imposto-seletivo.ts` (fora do porte): `avisoSeletivo(ncm, data)` usa as MESMAS consultas do porte (`buscarAliquotaAdValoremProduto`, `buscarAliquotaAdRem`, id do tributo IS = 1) e diz se o NCM tem IS e se a alíquota já foi publicada.
- **Revenda**: classificação oficial do IS `200007` ("Venda de bem ou serviço tributado pelo IS em operação anterior", CST 200, não ocorrência). A calculadora devolve `vIS = 0`, memória "Sem Cálculo", e a CBS/IBS normais. Ela ainda exige `aliquotasNominais.impostoSeletivo`; mandamos `{ adValorem: 0 }` só para preencher. Teste prova que 0, 7 e 50 dão o mesmo `IBSCBS` e `vIS = 0`; `porte:comparar` ganhou 20 casos de revenda (0 e 9) contra o Java.
- **Fabricação/extração/importação**: o IS entra na base da CBS/IBS (testado: base 100 + IS 5 → vBC 105), então sem alíquota oficial nada sai certo: estado `IMPOSTO_SELETIVO_SEM_ALIQUOTA`, "não calculado" com o motivo.
- Simulação (`motor.ts`, `/api/calcular`): campo opcional `seletivo: "revenda" | "fabricacao"`. Sem ele, para NCM com IS, devolve `IMPOSTO_SELETIVO_ESCOLHER` e a tela pergunta "Eu revendo" / "Eu fabrico ou importo". Resultado de revenda mostra "Imposto Seletivo: não cobrado nesta venda" com a classificação e o artigo da memória oficial (Art. 410).
- Importação de XML (`lote.ts`, `lote-pedidos.ts`): o item leva o CFOP. CFOP de revenda (`5/6` + `102`, `104`, `106`, `403`, `405`) calcula com o grupo de revenda; outros CFOPs ficam "não calculado" com o motivo. O resto da nota segue igual.
- API/MCP (`simular_tributos`, `comparar_cenarios`): campo `seletivo` no esquema.
- Busca: `exportar-codigos.ts` confere NCM com IS como revenda; `codigos-oficiais.json` passou de 10.417 para 10.516 NCMs (0 recusados).
- Página `/imposto-seletivo` (no sitemap): o que é, quem paga (pela tabela oficial de classificações), MP 1.399/2026 como fonte (sem mostrar as alíquotas da MP: não passaram pela calculadora), lista oficial dos 99 NCMs por grupo, com descrição da Receita. Pergunta nova na central de ajuda.
- Teste-sentinela: se a Receita publicar qualquer alíquota de IS, `imposto-seletivo.test.ts` quebra, avisando que é hora de ligar o cálculo para quem fabrica.

## Critérios de aceite

- [x] Cerveja (22030000) revendida em SP, R$ 100: CBS R$ 10,40 + IBS R$ 0,10, igual a um produto sem IS (teste e print).
- [x] Fabricação: "não calculado" com o motivo, nunca número inventado (teste e print).
- [x] Importação: CFOP 5102 calcula, 5101 não calcula, item comum da mesma nota segue igual (teste).
- [x] `npm run porte:comparar`: 1.539/1.539 idênticos ao Java 1.7.3 (inclui os 20 casos novos); 30 dourados e 52 atividades OK.
- [x] Lint, 307 testes, tipos, build. Prints em `/mnt/project-files/telas-site/imposto-seletivo/` (iPhone 13 e 1366 px).
- [ ] Revisão contábil da página `/imposto-seletivo` e da lista de CFOPs de revenda.
- [ ] Quando a Receita publicar as alíquotas do IS: ligar o cálculo para quem fabrica (ver `docs/manutencao.md`).
